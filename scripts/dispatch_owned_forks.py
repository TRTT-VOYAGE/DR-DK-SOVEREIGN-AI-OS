#!/usr/bin/env python3
"""Dispatch the single allowlisted OS-AI repository health task to installed forks."""
from __future__ import annotations

import json
import os
import re
import sys
import time
from pathlib import Path
import urllib.parse
from typing import Any

from scripts.rollout_worker_receivers import (
    GitHubAPI,
    GitHubAPIError,
    list_owned_repositories,
    select_targets,
)

RECEIVER_PATH = ".github/workflows/os-ai-worker-receiver.yml"
WORKER_PATH = ".github/os-ai/worker.py"
COMMAND_PATTERN = re.compile(r"[a-z0-9][a-z0-9-]{0,63}")
SUPPORTED_COMMANDS = {"os-ai-health-and-rules-sync"}
DEFAULT_TARGET_SCOPE = "SINGLE_REPO"
REGISTRY_PATH = Path(__file__).resolve().parents[1] / "registry" / "repositories.json"


def validate_envelope(command: str, note: str) -> dict[str, Any]:
    if not COMMAND_PATTERN.fullmatch(command or ""):
        raise ValueError("task_command must be a lowercase 1-64 character slug.")
    if command not in SUPPORTED_COMMANDS:
        raise ValueError("task_command is not in the OS-AI worker allowlist.")
    if not isinstance(note, str) or len(note) > 500:
        raise ValueError("evidence_note must be a string of at most 500 characters.")
    return {
        "event_type": "drdk-os-command",
        "client_payload": {
            "command": command,
            "note": note,
            "origin": "DR-DK-SOVEREIGN-AI-OS",
        },
    }



def validate_registry_enrollment(
    scope: str,
    targets: list[dict[str, Any]],
    registry: dict[str, Any],
) -> None:
    """Fail closed unless every dispatched fork is explicitly reviewed and enrolled."""
    records = registry.get("repository_records")
    if not isinstance(records, list):
        raise ValueError("BLOCKED: repository registry has no valid repository_records list.")

    by_name: dict[str, dict[str, Any]] = {}
    for record in records:
        if not isinstance(record, dict):
            raise ValueError("BLOCKED: repository registry contains a malformed record.")
        name = record.get("repository")
        if not isinstance(name, str) or not name.startswith("TRTT-VOYAGE/"):
            continue
        if name in by_name:
            raise ValueError(f"BLOCKED: duplicate registry record for {name}.")
        by_name[name] = record

    target_names = {
        repo.get("full_name", f"TRTT-VOYAGE/{repo.get('name', '')}")
        for repo in targets
    }
    if scope == "ALL_OWNED_FORKS":
        if registry.get("inventory_complete") is not True:
            raise ValueError("BLOCKED: fleet dispatch requires inventory_complete=true.")
        if registry.get("inventory_count") != len(records):
            raise ValueError("BLOCKED: fleet dispatch requires inventory_count to match registry records.")
        registered_forks = {
            name for name, record in by_name.items()
            if record.get("is_fork") is True
        }
        if target_names != registered_forks:
            raise ValueError("BLOCKED: selected fleet targets do not exactly match the complete registered fork inventory.")
    elif scope != "SINGLE_REPO":
        raise ValueError("BLOCKED: unsupported dispatch scope.")

    required_reviews = (
        "origin_and_license_review",
        "permissions_review",
        "security_review",
        "capability_contract",
    )
    for name in sorted(target_names):
        record = by_name.get(name)
        if record is None:
            raise ValueError(f"BLOCKED: {name} has no explicit registry enrollment.")
        if record.get("is_fork") is not True:
            raise ValueError(f"BLOCKED: {name} is not recorded as an owned fork.")
        if record.get("integration_status") != "enrolled" or record.get("runtime_enabled") is not True:
            raise ValueError(f"BLOCKED: {name} is not explicitly enrolled with runtime_enabled=true.")
        if "health_audit_pr" not in (record.get("allowed_operations") or []):
            raise ValueError(f"BLOCKED: {name} does not allow the health_audit_pr operation.")
        for field in required_reviews:
            if record.get(field) != "passed":
                raise ValueError(f"BLOCKED: {name} requires {field}=passed before dispatch.")


def receiver_is_installed(api: GitHubAPI, repo: dict[str, Any]) -> bool:
    full_name = repo.get("full_name", f"TRTT-VOYAGE/{repo.get('name', '')}")
    base = urllib.parse.quote(repo.get("default_branch", ""), safe="")
    for path in (RECEIVER_PATH, WORKER_PATH):
        encoded_path = urllib.parse.quote(path, safe="/")
        try:
            api.request("GET", f"/repos/{full_name}/contents/{encoded_path}?ref={base}")
        except GitHubAPIError as error:
            if error.status == 404:
                return False
            raise
    return True


def dispatch_one(api: GitHubAPI, repo: dict[str, Any], payload: dict[str, Any]) -> str:
    full_name = repo.get("full_name", f"TRTT-VOYAGE/{repo.get('name', '')}")
    if not receiver_is_installed(api, repo):
        return "SKIPPED_RECEIVER_OR_WORKER_NOT_INSTALLED"
    api.request("POST", f"/repos/{full_name}/dispatches", payload)
    return "PASS_HTTP_204_ACCEPTED"


def main() -> int:
    command = os.environ.get("TASK_COMMAND", "")
    note = os.environ.get("EVIDENCE_NOTE", "")
    scope = os.environ.get("TARGET_SCOPE", DEFAULT_TARGET_SCOPE)
    repo_name = os.environ.get("TARGET_REPO", "").strip()
    token = os.environ.get("GITHUB_TOKEN", "")
    payload = validate_envelope(command, note)
    api = GitHubAPI(token)
    all_repos = list_owned_repositories(api)
    targets = select_targets(all_repos, scope, repo_name)
    registry = json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))
    validate_registry_enrollment(scope, targets, registry)

    counts: dict[str, int] = {}
    failures = 0
    print(f"Inventory: {len(all_repos)} repositories visible; {len(targets)} eligible fork target(s).")
    for index, repo in enumerate(targets, start=1):
        full_name = repo.get("full_name", repo.get("name", "unknown"))
        try:
            status = dispatch_one(api, repo, payload)
        except Exception as error:
            status = f"FAIL:{type(error).__name__}:{error}"
            failures += 1
        key = status.split(":", 1)[0]
        counts[key] = counts.get(key, 0) + 1
        print(f"[{index}/{len(targets)}] {full_name}: {status}")
        time.sleep(0.15)

    print("SUMMARY: " + json.dumps({"targets": len(targets), "failures": failures, "statuses": counts}, sort_keys=True))
    print("NOTE: HTTP 204 confirms event acceptance only; each target workflow and health-report PR must be verified separately.")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
