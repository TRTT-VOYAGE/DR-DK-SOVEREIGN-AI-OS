#!/usr/bin/env python3
"""Run the single allowlisted OS-AI repository health task.

This worker does not execute event-supplied shell commands, deploy, publish,
send messages, modify application source, or write to the default branch.
It creates a repository manifest and an evidence report for an Owner-reviewed PR.
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

OWNER = "TRTT-VOYAGE"
CONTROL_PLANE = "https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS"
WORKER_VERSION = "1.2.0"
SUPPORTED_COMMANDS = {"os-ai-health-and-rules-sync"}
RUN_ID_PATTERN = re.compile(r"[0-9]{1,24}")
SOURCE_MANIFESTS = (
    "package.json",
    "pyproject.toml",
    "requirements.txt",
    "Cargo.toml",
    "go.mod",
    "pom.xml",
    "Gemfile",
)


def validate_dispatch_event(event: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    sender = (event.get("sender") or {}).get("login")
    payload = event.get("client_payload") or {}
    repository = event.get("repository") or {}

    if sender != OWNER:
        raise ValueError("BLOCKED: dispatch sender is not the verified OS owner.")
    if payload.get("origin") != "DR-DK-SOVEREIGN-AI-OS":
        raise ValueError("BLOCKED: unexpected dispatch origin.")
    command = payload.get("command")
    if command not in SUPPORTED_COMMANDS:
        raise ValueError("BLOCKED: command is not in the worker allowlist.")
    note = payload.get("note")
    if not isinstance(note, str) or len(note) > 500:
        raise ValueError("BLOCKED: evidence note must be a string of at most 500 characters.")

    owner = (repository.get("owner") or {}).get("login")
    if owner != OWNER or repository.get("fork") is not True:
        raise ValueError("BLOCKED: target is not an owned fork in the verified fleet.")
    if repository.get("archived") is True:
        raise ValueError("BLOCKED: archived repositories are not eligible.")
    if not isinstance(repository.get("default_branch"), str) or not repository["default_branch"]:
        raise ValueError("BLOCKED: target repository has no default branch.")

    full_name = repository.get("full_name")
    if not isinstance(full_name, str) or not full_name.startswith(OWNER + "/"):
        raise ValueError("BLOCKED: repository full name does not match the verified owner.")
    return repository, payload


def collect_checks(root: Path) -> dict[str, Any]:
    """Collect deterministic repository-contract signals without executing project code."""
    readme_paths = [root / name for name in ("README.md", "README.rst", "README") if (root / name).is_file()]
    readme = bool(readme_paths)
    readme_text = "\n".join(path.read_text(encoding="utf-8", errors="replace") for path in readme_paths)
    license_names = ("LICENSE", "LICENSE.md", "LICENSE.txt", "COPYING")
    license_paths = [root / name for name in license_names if (root / name).is_file()]
    license_file = bool(license_paths)
    license_directory = (root / "LICENSES").is_dir()
    license_files = []
    declared_spdx_identifiers: set[str] = set()
    for path in license_paths:
        raw = path.read_bytes()
        text = raw.decode("utf-8", errors="replace")
        identifiers = re.findall(
            r"^\s*SPDX-License-Identifier:\s*([^\r\n]+)",
            text, re.I | re.M,
        )
        declared_spdx_identifiers.update(identifier.strip() for identifier in identifiers if identifier.strip())
        license_files.append({
            "path": path.relative_to(root).as_posix(),
            "sha256": hashlib.sha256(raw).hexdigest(),
            "size_bytes": len(raw),
            "spdx_identifiers": sorted(identifier.strip() for identifier in identifiers if identifier.strip()),
        })
    code_overview_present = bool(re.search(r"^#{1,4}\s+(?:code overview|architecture|project structure)\b", readme_text, re.I | re.M))
    attribution_heading_present = bool(re.search(r"^#{1,4}\s+original creator\s*&\s*upstream attribution\b", readme_text, re.I | re.M))
    workflows_dir = root / ".github" / "workflows"
    workflow_files = []
    if workflows_dir.is_dir():
        workflow_files = sorted(
            item.name for item in workflows_dir.iterdir()
            if item.is_file() and item.suffix.lower() in {".yml", ".yaml"}
        )
    workflow_names = [name.lower() for name in workflow_files]
    security_workflow_signals = {
        "codeql_workflow_files": [name for name in workflow_files if "codeql" in name.lower()],
        "secret_scanning_workflow_files": [
            name for name in workflow_files
            if any(token in name.lower() for token in ("gitleaks", "secret", "trufflehog"))
        ],
        "dependency_scanning_workflow_files": [
            name for name in workflow_files
            if any(token in name.lower() for token in ("dependabot", "dependency", "osv", "snyk"))
        ],
        "container_scanning_workflow_files": [
            name for name in workflow_files
            if any(token in name.lower() for token in ("trivy", "grype", "container-scan"))
        ],
    }
    manifests = [name for name in SOURCE_MANIFESTS if (root / name).is_file()]
    github_dir = root / ".github"
    governance_files = {
        "codeowners_present": (root / "CODEOWNERS").is_file() or (github_dir / "CODEOWNERS").is_file(),
        "security_policy_present": (root / "SECURITY.md").is_file() or (github_dir / "SECURITY.md").is_file(),
        "dependabot_config_present": (github_dir / "dependabot.yml").is_file() or (github_dir / "dependabot.yaml").is_file(),
    }
    lockfiles = sorted(
        path.name for path in root.iterdir()
        if path.is_file() and (
            path.name in {"package-lock.json", "pnpm-lock.yaml", "yarn.lock", "poetry.lock",
                          "Pipfile.lock", "Cargo.lock", "go.sum", "Gemfile.lock"}
            or path.name.endswith(".lock")
        )
    )
    warnings = []
    if not readme:
        warnings.append("README_MISSING")
    if not license_file and not license_directory:
        warnings.append("LICENSE_FILE_MISSING")
    if not code_overview_present:
        warnings.append("CODE_OVERVIEW_MISSING")
    if not attribution_heading_present:
        warnings.append("ORIGINAL_CREATOR_ATTRIBUTION_SECTION_MISSING")
    if manifests and not lockfiles:
        warnings.append("NO_ROOT_LOCKFILE_DETECTED")
    if not workflow_files:
        warnings.append("GITHUB_ACTIONS_WORKFLOWS_MISSING")
    if not security_workflow_signals["codeql_workflow_files"]:
        warnings.append("CODEQL_WORKFLOW_NOT_DETECTED")
    if not security_workflow_signals["secret_scanning_workflow_files"]:
        warnings.append("SECRET_SCANNING_WORKFLOW_NOT_DETECTED")
    if not security_workflow_signals["dependency_scanning_workflow_files"]:
        warnings.append("DEPENDENCY_SCANNING_WORKFLOW_NOT_DETECTED")
    if not security_workflow_signals["container_scanning_workflow_files"]:
        warnings.append("CONTAINER_SCANNING_WORKFLOW_NOT_DETECTED")
    return {
        "readme_present": readme,
        "code_overview_present": code_overview_present,
        "original_creator_attribution_section_present": attribution_heading_present,
        "license_file_present": license_file,
        "license_files": license_files,
        "declared_spdx_identifiers": sorted(declared_spdx_identifiers),
        "licenses_directory_present": license_directory,
        "github_actions_workflow_count": len(workflow_files),
        "github_actions_workflows": workflow_files[:50],
        "security_workflow_signals": security_workflow_signals,
        "security_workflow_signal_note": (
            "Filename-based workflow inventory only; it does not prove that a scanner is enabled, "
            "configured correctly, or has completed a successful scan."
        ),
        "project_manifests": manifests,
        "root_lockfiles": lockfiles[:50],
        "governance": governance_files,
        "warnings": warnings,
        "os_ai_manifest_previously_present": (root / ".github" / "os-ai" / "manifest.json").is_file(),
    }


def build_artifacts(
    event: dict[str, Any],
    run_id: str,
    run_attempt: str,
    *,
    root: Path | None = None,
    now: datetime | None = None,
) -> tuple[dict[str, Any], dict[str, Any], str, str]:
    repository, payload = validate_dispatch_event(event)
    if not RUN_ID_PATTERN.fullmatch(str(run_id)) or not RUN_ID_PATTERN.fullmatch(str(run_attempt)):
        raise ValueError("BLOCKED: GitHub run identifiers must be numeric.")
    root = root or Path.cwd()
    checked_at = (now or datetime.now(timezone.utc)).astimezone(timezone.utc).isoformat()
    checks = collect_checks(root)
    parent = repository.get("parent") or {}
    parent_license = parent.get("license") or {}
    upstream_full_name = parent.get("full_name")
    upstream_url = parent.get("html_url")
    upstream_spdx_id = parent_license.get("spdx_id")
    readme_paths = [root / name for name in ("README.md", "README.rst", "README") if (root / name).is_file()]
    readme_content = "\n".join(path.read_text(encoding="utf-8", errors="replace") for path in readme_paths)
    section_match = re.search(
        r"^#{1,4}\s+original creator\s*&\s*upstream attribution\b([\s\S]*?)(?=^#{1,4}\s|\Z)",
        readme_content, re.I | re.M,
    )
    attribution_section = section_match.group(1).lower() if section_match else ""
    upstream_owner = upstream_full_name.split("/", 1)[0] if isinstance(upstream_full_name, str) and "/" in upstream_full_name else None
    fork_url = repository.get("html_url")
    license_label = upstream_spdx_id or parent_license.get("name")
    attribution_evidence = {
        "upstream_repository_mentioned": bool(upstream_full_name and upstream_full_name.lower() in attribution_section),
        "upstream_creator_or_organization_mentioned": bool(upstream_owner and upstream_owner.lower() in attribution_section),
        "upstream_url_mentioned": bool(upstream_url and upstream_url.lower() in attribution_section),
        "upstream_license_mentioned": bool(license_label and license_label.lower() in attribution_section),
        "fork_url_mentioned": bool(fork_url and fork_url.lower() in attribution_section),
        "changes_described": bool(re.search(r"\bchanges?\s+(?:made|by|in)\b|\btrtt voyage changes\b", attribution_section, re.I)),
    }
    attribution_complete = bool(
        checks["original_creator_attribution_section_present"]
        and all(attribution_evidence.values())
    )
    declared_spdx_identifiers = checks["declared_spdx_identifiers"]
    spdx_matches_upstream = (
        upstream_spdx_id in declared_spdx_identifiers
        if upstream_spdx_id and declared_spdx_identifiers
        else None
    )
    checks["upstream_provenance"] = {
        "upstream_repository": upstream_full_name,
        "upstream_url": upstream_url,
        "upstream_license_spdx_id": upstream_spdx_id,
        "upstream_license_name": parent_license.get("name"),
        "upstream_license_metadata_available": bool(upstream_spdx_id or parent_license.get("name")),
        "fork_declared_spdx_identifiers": declared_spdx_identifiers,
        "fork_spdx_matches_upstream": spdx_matches_upstream,
        "attribution_evidence": attribution_evidence,
        "original_creator_attribution_complete": attribution_complete,
        "legal_compatibility_reviewed": False,
        "note": "Checks README attribution evidence and upstream metadata only; this does not establish licence compatibility or legal compliance.",
    }
    if not upstream_spdx_id and not parent_license.get("name"):
        checks["warnings"].append("UPSTREAM_LICENSE_METADATA_UNAVAILABLE")
    if spdx_matches_upstream is False:
        checks["warnings"].append("LICENSE_SPDX_DECLARATION_MISMATCH")
    if not attribution_complete:
        checks["warnings"].append("UPSTREAM_ATTRIBUTION_INCOMPLETE")
    full_name = repository["full_name"]
    manifest_path = ".github/os-ai/manifest.json"
    report_path = f".github/os-ai/reports/health-{run_id}-{run_attempt}.json"

    manifest_file = root / manifest_path
    manifest: dict[str, Any] = {}
    if manifest_file.is_file():
        try:
            existing = json.loads(manifest_file.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as error:
            raise ValueError("BLOCKED: existing OS-AI manifest is unreadable; refusing to overwrite it.") from error
        if not isinstance(existing, dict):
            raise ValueError("BLOCKED: existing OS-AI manifest must be a JSON object.")
        manifest.update(existing)

    manifest.update({
        "schema_version": 1,
        "owner": OWNER,
        "repository": full_name,
        "upstream": parent.get("full_name"),
        "control_plane": CONTROL_PLANE,
        "integration_mode": "owner-dispatched-health-audit-pr",
        "worker_version": WORKER_VERSION,
        "execution_policy": "allowlisted-health-audit-only",
        "last_health_report": report_path,
        "last_health_check_at": checked_at,
        "production_runtime_verified": False,
    })
    report = {
        "schema_version": 1,
        "report_type": "os-ai-repository-health",
        "repository": full_name,
        "upstream": parent.get("full_name"),
        "default_branch": repository["default_branch"],
        "visibility": repository.get("visibility"),
        "checked_at": checked_at,
        "dispatch": {
            "sender": OWNER,
            "origin": payload["origin"],
            "command": payload["command"],
            "note": payload["note"],
        },
        "checks": checks,
        "result": "HEALTH_REPORT_GENERATED",
        "limitations": [
            "This is a repository metadata and file-presence audit, not a runtime integration test.",
            "No application source code, production settings, secrets, or default-branch files were changed.",
            "External services, deployments, publishing, messaging, and payments were not tested.",
        ],
        "run_id": str(run_id),
        "run_attempt": str(run_attempt),
        "worker_version": WORKER_VERSION,
        "policy_reference": "https://github.com/TRTT-VOYAGE/The-Rules/blob/main/TRTT-VOYAGE-GITHUB-USAGE-POLICY.md",
    }
    return manifest, report, manifest_path, report_path


def run() -> int:
    event_path = os.environ.get("GITHUB_EVENT_PATH", "")
    if not event_path:
        raise ValueError("GITHUB_EVENT_PATH is required.")
    event = json.loads(Path(event_path).read_text(encoding="utf-8"))
    manifest, report, manifest_path, report_path = build_artifacts(
        event,
        os.environ.get("GITHUB_RUN_ID", ""),
        os.environ.get("GITHUB_RUN_ATTEMPT", ""),
    )
    for relative_path, value in ((manifest_path, manifest), (report_path, report)):
        target = Path(relative_path)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    output_path = os.environ.get("GITHUB_OUTPUT")
    if output_path:
        with open(output_path, "a", encoding="utf-8") as output:
            output.write(f"manifest_path={manifest_path}\n")
            output.write(f"report_path={report_path}\n")
            output.write(f"report_result={report['result']}\n")
    print(f"PASS: generated OS-AI manifest and health report for {report['repository']}.")
    print("NOTE: an Owner-reviewed PR is required; no default-branch or external service action was performed.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(run())
    except (OSError, ValueError, json.JSONDecodeError) as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(2)
