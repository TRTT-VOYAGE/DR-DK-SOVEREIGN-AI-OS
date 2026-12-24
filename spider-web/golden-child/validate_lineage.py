#!/usr/bin/env python3
"""Fail-closed validation for current and historical Golden Child lineage records."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent
CURRENT_PATH = ROOT / "instances" / "DKLP-0002.json"
GATE_PATH = ROOT / "instances" / "DKLP-0002.first-step-gate.json"
RECONCILIATION_GATE_PATH = ROOT / "instances" / "DKLP-0007.first-step-gate.json"
HISTORICAL_PATH = ROOT / "child-manifest.example.json"
MOTHER_PR_URL = "https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/682"
MOTHER_TASK_ID = "DKLP-0002"
PARENT_TASK_ID = "DKLP-0001"
REPOSITORY = "TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE"
REPOSITORY_ID = 1475803227
MERGED_CHILD_HEAD_SHA = "6c25026e9efea341d4e293356b5a49411fe097ab"
MERGED_CHILD_MERGE_SHA = "8e9bc32df272fab530ea53ae82e3536e1ed34b60"
MERGED_CHILD_AT = "2026-12-24T14:28:35Z"
URL_RE = re.compile(r"^https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+/pull/[1-9][0-9]*$")
TASK_RE = re.compile(r"^DKLP-[0-9]{4}$")
SHA_RE = re.compile(r"^[a-f0-9]{40}$")


def validate_manifest(manifest: dict[str, Any], *, historical: bool = False) -> list[str]:
    errors: list[str] = []
    lineage = manifest.get("task_lineage")
    repository = manifest.get("repository")
    pull = manifest.get("pull_request")
    boundaries = manifest.get("boundaries")
    evidence = manifest.get("evidence")
    scope = manifest.get("scope")

    if not isinstance(lineage, dict):
        return ["task_lineage must be an object"]
    if not all(isinstance(item, dict) for item in (repository, pull, boundaries, evidence, scope)):
        return ["repository, pull_request, boundaries, evidence and scope must be objects"]

    expected_kind = "HISTORICAL" if historical else "CURRENT"
    if lineage.get("record_kind") != expected_kind:
        errors.append(f"record_kind must be {expected_kind}")

    if repository.get("full_name") != REPOSITORY:
        errors.append("repository full_name does not match the scoped target")
    if repository.get("repository_id") != REPOSITORY_ID:
        errors.append("repository_id does not match the verified target")
    if pull.get("base") != repository.get("default_branch"):
        errors.append("Child PR base must equal the target default branch")

    if historical:
        if lineage.get("mother_task_pool_pr_url") is not None or lineage.get("task_id") is not None:
            errors.append("historical record must not invent a current Mother task assignment")
        if pull.get("number") != 622 or pull.get("state") != "merged":
            errors.append("historical fixture must remain the merged Golden Child baseline #622")
        if lineage.get("parent_pr_url") != "https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/616":
            errors.append("historical parent reference must remain PR #616")
    else:
        if lineage.get("mother_task_pool_pr_url") != MOTHER_PR_URL:
            errors.append("current Child must reference the permanent Mother Task Pool PR #682")
        if lineage.get("task_id") != MOTHER_TASK_ID:
            errors.append("current Child must carry exactly task DKLP-0002")
        if lineage.get("parent_task_id") != PARENT_TASK_ID:
            errors.append("current Child must identify parent task DKLP-0001")
        if lineage.get("parent_pr_url") != MOTHER_PR_URL:
            errors.append("current Child parent PR must point to the Mother Task Pool")
        if lineage.get("generation") != 1:
            errors.append("DKLP-0002 must be generation 1")
        if not isinstance(pull.get("number"), int) or pull.get("number") < 1:
            errors.append("current Child PR number must be a positive integer")
        if pull.get("url") != f"https://github.com/{REPOSITORY}/pull/{pull.get('number')}":
            errors.append("current Child PR URL and number do not agree")
        if pull.get("state") not in {"open", "closed", "merged"}:
            errors.append("current Child PR state is invalid")
        head_sha = pull.get("head_sha")
        if head_sha is not None and not SHA_RE.fullmatch(str(head_sha)):
            errors.append("head_sha must be null or a 40-character lowercase SHA")
        if pull.get("state") != "merged":
            errors.append("current DKLP-0002 Child PR must be recorded as merged after verified merge")
        if head_sha != MERGED_CHILD_HEAD_SHA:
            errors.append("current Child source head SHA does not match the verified merged PR head")
        if pull.get("merge_commit_sha") != MERGED_CHILD_MERGE_SHA:
            errors.append("current Child merge_commit_sha does not match the verified merge commit")
        if pull.get("merged_at") != MERGED_CHILD_AT:
            errors.append("current Child merged_at does not match the verified GitHub merge timestamp")
        named_checks = {item.get("name"): item for item in evidence.get("checks", []) if isinstance(item, dict)}
        for name in (
            "GitHub Actions exact-head checks",
            "Golden Child lineage validator and regression workflow",
            "Main-branch merge and changed-file read-back",
        ):
            item = named_checks.get(name)
            if not item or item.get("status") != "PASS" or not item.get("url"):
                errors.append(f"current Child evidence {name} must be PASS with a URL")

    if pull.get("state") == "merged":
        if not SHA_RE.fullmatch(str(pull.get("head_sha") or "")):
            errors.append("merged Child PR must include a 40-character source head SHA")
        if not SHA_RE.fullmatch(str(pull.get("merge_commit_sha") or "")):
            errors.append("merged Child PR must include a 40-character merge_commit_sha")
        if not isinstance(pull.get("merged_at"), str) or not pull.get("merged_at"):
            errors.append("merged Child PR must include merged_at")
    elif pull.get("merge_commit_sha") is not None or pull.get("merged_at") is not None:
        errors.append("unmerged Child PR must not claim merge metadata")

    if not URL_RE.fullmatch(str(lineage.get("parent_pr_url") or "")):
        errors.append("parent_pr_url must be a canonical GitHub PR URL")

    if boundaries.get("private_data_excluded") is not True:
        errors.append("private data must remain excluded")
    if boundaries.get("secrets_excluded") is not True:
        errors.append("secrets must remain excluded")
    for key in ("default_branch_write", "force_push", "production_activation"):
        if boundaries.get(key) is not False:
            errors.append(f"{key} must remain false")

    if not historical and scope.get("dependency_edges") != []:
        errors.append("task lineage must not be misrepresented as a technical repository dependency")
    if evidence.get("runtime") != "NOT TESTED":
        errors.append("runtime must remain NOT TESTED until independently evidenced")
    if evidence.get("deployment") != "NOT TESTED":
        errors.append("deployment must remain NOT TESTED until independently evidenced")

    return errors


EXPECTED_GATE_CHECKS = [
    "source_identity", "owner_authorization", "repository_identity_and_access",
    "bounded_scope_and_allowed_paths", "existing_work_and_duplicate_check",
    "dependencies_and_base_freshness", "privacy_security_and_provenance",
    "observable_acceptance_criteria", "test_authorization_and_restrictions",
    "idempotency_and_lineage",
]


def validate_gate(gate: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    if gate.get("task_id") != MOTHER_TASK_ID:
        errors.append("First-Step Gate task_id must be DKLP-0002")
    if gate.get("mother_pr_url") != MOTHER_PR_URL:
        errors.append("First-Step Gate must reference Mother PR #682")
    if gate.get("child_pr_url") != "https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/683":
        errors.append("First-Step Gate must reference Child PR #683")
    if gate.get("base_branch") != "main":
        errors.append("First-Step Gate base branch must be main")
    checks = gate.get("checks")
    if not isinstance(checks, list) or [item.get("id") for item in checks if isinstance(item, dict)] != EXPECTED_GATE_CHECKS:
        errors.append("First-Step Gate must contain all ten checks in canonical order")
        checks = checks if isinstance(checks, list) else []
    for item in checks:
        if not isinstance(item, dict):
            errors.append("First-Step Gate check must be an object")
            continue
        if item.get("status") != "PASS":
            errors.append(f"First-Step Gate check {item.get('id')} is not PASS")
        if not item.get("evidence_refs"):
            errors.append(f"First-Step Gate check {item.get('id')} has no evidence_refs")
    if gate.get("overall_status") != "PASS":
        errors.append("First-Step Gate overall status must be PASS")
    authority = gate.get("authority", {})
    if authority.get("default_branch_write_allowed") is not False:
        errors.append("First-Step Gate must not grant default-branch write authority")
    if authority.get("merge_authority_granted") is not False:
        errors.append("First-Step Gate must not grant merge authority")
    if authority.get("publish_allowed") is not False or authority.get("deploy_allowed") is not False:
        errors.append("First-Step Gate must not grant publish or deploy authority")
    return errors


def validate_reconciliation_gate(gate: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    if gate.get("task_id") != "DKLP-0007":
        errors.append("Reconciliation Gate task_id must be DKLP-0007")
    if gate.get("mother_pr_url") != MOTHER_PR_URL:
        errors.append("Reconciliation Gate must reference Mother PR #682")
    if not URL_RE.fullmatch(str(gate.get("child_pr_url") or "")):
        errors.append("Reconciliation Gate must reference the opened DKLP-0007 Child PR")
    if gate.get("base_branch") != "main":
        errors.append("Reconciliation Gate base branch must be main")
    if gate.get("base_sha") != MERGED_CHILD_MERGE_SHA:
        errors.append("Reconciliation Gate base SHA must match the verified current main commit")
    checks = gate.get("checks")
    if not isinstance(checks, list) or [item.get("id") for item in checks if isinstance(item, dict)] != EXPECTED_GATE_CHECKS:
        errors.append("Reconciliation Gate must contain all ten checks in canonical order")
        checks = checks if isinstance(checks, list) else []
    for item in checks:
        if not isinstance(item, dict):
            errors.append("Reconciliation Gate check must be an object")
            continue
        if item.get("status") != "PASS":
            errors.append(f"Reconciliation Gate check {item.get('id')} is not PASS")
        if not item.get("evidence_refs"):
            errors.append(f"Reconciliation Gate check {item.get('id')} has no evidence_refs")
    if gate.get("overall_status") != "PASS":
        errors.append("Reconciliation Gate overall status must be PASS")
    authority = gate.get("authority", {})
    if authority.get("bridge_planning_allowed") is not True:
        errors.append("Reconciliation Gate must permit bounded bridge planning")
    for key in ("default_branch_write_allowed", "merge_authority_granted", "publish_allowed", "deploy_allowed"):
        if authority.get(key) is not False:
            errors.append(f"Reconciliation Gate must not grant {key}")
    return errors


INSTANCES_DIR = ROOT / "instances"

def discover_current_manifests(instances_dir: Path = INSTANCES_DIR) -> list[Path]:
    """Discover every current Child manifest; exclude First-Step Gate sidecars."""
    return sorted(
        path for path in instances_dir.glob("DKLP-*.json")
        if not path.name.endswith(".first-step-gate.json")
    )


def discover_first_step_gates(instances_dir: Path = INSTANCES_DIR) -> list[Path]:
    """Discover every task-linked First-Step Gate sidecar."""
    return sorted(instances_dir.glob("DKLP-*.first-step-gate.json"))


def validate_manifest_dynamic(manifest: dict[str, Any]) -> list[str]:
    """Validate a current Child manifest without task-specific hard-coded IDs."""
    errors: list[str] = []
    lineage = manifest.get("task_lineage")
    repository = manifest.get("repository")
    pull = manifest.get("pull_request")
    boundaries = manifest.get("boundaries")
    evidence = manifest.get("evidence")
    scope = manifest.get("scope")
    if not isinstance(lineage, dict):
        return ["task_lineage must be an object"]
    if not all(isinstance(item, dict) for item in (repository, pull, boundaries, evidence, scope)):
        return ["repository, pull_request, boundaries, evidence and scope must be objects"]

    if lineage.get("record_kind") != "CURRENT":
        errors.append("record_kind must be CURRENT")
    if lineage.get("mother_task_pool_pr_url") != MOTHER_PR_URL:
        errors.append("current Child must reference permanent Mother PR #682")
    task_id = lineage.get("task_id")
    if not isinstance(task_id, str) or not TASK_RE.fullmatch(task_id):
        errors.append("current Child task_id must match DKLP-####")
    parent_task_id = lineage.get("parent_task_id")
    if parent_task_id is not None and (
        not isinstance(parent_task_id, str) or not TASK_RE.fullmatch(parent_task_id)
    ):
        errors.append("parent_task_id must be null or match DKLP-####")
    generation = lineage.get("generation")
    if type(generation) is not int or generation < 0:
        errors.append("generation must be a non-negative integer")
    if not URL_RE.fullmatch(str(lineage.get("parent_pr_url") or "")):
        errors.append("parent_pr_url must be a canonical GitHub PR URL")

    if repository.get("full_name") != REPOSITORY:
        errors.append("repository full_name does not match the scoped target")
    if repository.get("repository_id") != REPOSITORY_ID:
        errors.append("repository_id does not match the verified target")
    if repository.get("visibility") != "public":
        errors.append("repository visibility must remain public")
    if not isinstance(repository.get("default_branch"), str) or not repository.get("default_branch"):
        errors.append("repository default_branch must be non-empty")
    if pull.get("base") != repository.get("default_branch"):
        errors.append("Child PR base must equal the target default branch")

    number = pull.get("number")
    if type(number) is not int or number < 1:
        errors.append("Child PR number must be a positive integer")
    elif pull.get("url") != f"https://github.com/{REPOSITORY}/pull/{number}":
        errors.append("Child PR URL and number do not agree")
    if pull.get("state") not in {"open", "closed", "merged"}:
        errors.append("Child PR state is invalid")
    head_sha = pull.get("head_sha")
    if head_sha is not None and not SHA_RE.fullmatch(str(head_sha)):
        errors.append("head_sha must be null or a 40-character lowercase SHA")
    if pull.get("state") == "merged":
        if not SHA_RE.fullmatch(str(head_sha or "")):
            errors.append("merged Child PR must include a 40-character source head SHA")
        if not SHA_RE.fullmatch(str(pull.get("merge_commit_sha") or "")):
            errors.append("merged Child PR must include a 40-character merge_commit_sha")
        if not isinstance(pull.get("merged_at"), str) or not pull.get("merged_at"):
            errors.append("merged Child PR must include merged_at")
    elif pull.get("merge_commit_sha") is not None or pull.get("merged_at") is not None:
        errors.append("unmerged Child PR must not claim merge metadata")

    if boundaries.get("private_data_excluded") is not True:
        errors.append("private data must remain excluded")
    if boundaries.get("secrets_excluded") is not True:
        errors.append("secrets must remain excluded")
    for key in ("default_branch_write", "force_push", "production_activation"):
        if boundaries.get(key) is not False:
            errors.append(f"{key} must remain false")
    if scope.get("dependency_edges") != []:
        errors.append("task lineage must not be misrepresented as a technical repository dependency")
    if evidence.get("runtime") != "NOT TESTED":
        errors.append("runtime must remain NOT TESTED until independently evidenced")
    if evidence.get("deployment") != "NOT TESTED":
        errors.append("deployment must remain NOT TESTED until independently evidenced")
    if not isinstance(evidence.get("checks"), list):
        errors.append("evidence.checks must be an array")
    return errors


def validate_gate_dynamic(gate: dict[str, Any], manifest: dict[str, Any]) -> list[str]:
    """Validate a First-Step Gate and bind it to its exact Child manifest."""
    errors: list[str] = []
    lineage = manifest.get("task_lineage", {})
    repository = manifest.get("repository", {})
    pull = manifest.get("pull_request", {})
    if gate.get("task_id") != lineage.get("task_id"):
        errors.append("First-Step Gate task_id must match its Child manifest")
    if gate.get("repository") != repository.get("full_name"):
        errors.append("First-Step Gate repository must match its Child manifest")
    if gate.get("mother_pr_url") != MOTHER_PR_URL:
        errors.append("First-Step Gate must reference Mother PR #682")
    if gate.get("child_pr_url") != pull.get("url"):
        errors.append("First-Step Gate child_pr_url must match its Child manifest")
    if gate.get("base_branch") != repository.get("default_branch"):
        errors.append("First-Step Gate base_branch must match the target default branch")
    if not SHA_RE.fullmatch(str(gate.get("base_sha") or "")):
        errors.append("First-Step Gate base_sha must be a 40-character lowercase SHA")
    checks = gate.get("checks")
    if not isinstance(checks, list) or [item.get("id") for item in checks if isinstance(item, dict)] != EXPECTED_GATE_CHECKS:
        errors.append("First-Step Gate must contain all ten checks in canonical order")
        checks = checks if isinstance(checks, list) else []
    for item in checks:
        if not isinstance(item, dict):
            errors.append("First-Step Gate check must be an object")
            continue
        if item.get("status") != "PASS":
            errors.append(f"First-Step Gate check {item.get('id')} is not PASS")
        if not item.get("evidence_refs"):
            errors.append(f"First-Step Gate check {item.get('id')} has no evidence_refs")
    if gate.get("overall_status") != "PASS":
        errors.append("First-Step Gate overall status must be PASS")
    authority = gate.get("authority", {})
    for key in ("default_branch_write_allowed", "merge_authority_granted", "publish_allowed", "deploy_allowed"):
        if authority.get(key) is not False:
            errors.append(f"First-Step Gate must not grant {key}")
    return errors


def validate_instances(instances_dir: Path = INSTANCES_DIR) -> list[str]:
    """Validate all discovered current manifests and their matching gate sidecars."""
    errors: list[str] = []
    manifest_paths = discover_current_manifests(instances_dir)
    gate_paths = discover_first_step_gates(instances_dir)
    manifests: dict[str, dict[str, Any]] = {}
    gates_seen: set[str] = set()

    for path in manifest_paths:
        filename_task_id = path.name[:-5]
        if not TASK_RE.fullmatch(filename_task_id):
            errors.append(f"{path.name}: filename must be DKLP-####.json")
            continue
        try:
            manifest = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            errors.append(f"{path.name}: cannot read valid JSON ({exc})")
            continue
        task_id = manifest.get("task_lineage", {}).get("task_id") if isinstance(manifest, dict) else None
        if task_id != filename_task_id:
            errors.append(f"{path.name}: filename task ID must match manifest task_lineage.task_id")
        if task_id in manifests:
            errors.append(f"{path.name}: duplicate current task_id {task_id}")
        else:
            manifests[filename_task_id] = manifest
        if filename_task_id == MOTHER_TASK_ID:
            errors.extend(f"{path.name}: {error}" for error in validate_manifest(manifest))
        else:
            errors.extend(f"{path.name}: {error}" for error in validate_manifest_dynamic(manifest))

    for path in gate_paths:
        task_id = path.name.split(".", 1)[0]
        try:
            gate = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            errors.append(f"{path.name}: cannot read valid JSON ({exc})")
            continue
        if task_id == "DKLP-0007":
            errors.extend(f"{path.name}: {error}" for error in validate_reconciliation_gate(gate))
            continue
        manifest = manifests.get(task_id)
        if manifest is None:
            errors.append(f"{path.name}: orphan First-Step Gate has no current Child manifest")
            continue
        gates_seen.add(task_id)
        if task_id == MOTHER_TASK_ID:
            errors.extend(f"{path.name}: {error}" for error in validate_gate(gate))
        else:
            errors.extend(f"{path.name}: {error}" for error in validate_gate_dynamic(gate, manifest))

    for task_id in manifests:
        if task_id not in gates_seen:
            errors.append(f"{task_id}: current Child manifest is missing its First-Step Gate")
    return errors


def validate() -> list[str]:
    errors: list[str] = []
    try:
        historical = json.loads(HISTORICAL_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        errors.append(f"historical baseline: cannot read valid JSON ({exc})")
    else:
        errors.extend(
            f"{HISTORICAL_PATH.name}: {error}"
            for error in validate_manifest(historical, historical=True)
        )
    errors.extend(validate_instances(INSTANCES_DIR))
    return errors


if __name__ == "__main__":
    problems = validate()
    if problems:
        for problem in problems:
            print(f"FAIL: {problem}")
        raise SystemExit(1)
    print("PASS: all discovered current Golden Child manifests, First-Step Gates and historical baseline are consistent.")
