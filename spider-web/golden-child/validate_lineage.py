#!/usr/bin/env python3
"""Fail-closed validation for current and historical Golden Child lineage records."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent
CURRENT_PATH = ROOT / "instances" / "DKLP-0002.json"
HISTORICAL_PATH = ROOT / "child-manifest.example.json"
MOTHER_PR_URL = "https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/682"
MOTHER_TASK_ID = "DKLP-0002"
PARENT_TASK_ID = "DKLP-0001"
REPOSITORY = "TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE"
REPOSITORY_ID = 1475803227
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


def validate() -> list[str]:
    errors: list[str] = []
    for path, historical in ((CURRENT_PATH, False), (HISTORICAL_PATH, True)):
        try:
            manifest = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            errors.append(f"{path.name}: cannot read valid JSON ({exc})")
            continue
        errors.extend(f"{path.name}: {error}" for error in validate_manifest(manifest, historical=historical))
    return errors


if __name__ == "__main__":
    problems = validate()
    if problems:
        for problem in problems:
            print(f"FAIL: {problem}")
        raise SystemExit(1)
    print("PASS: current Golden Child lineage and historical baseline are consistent.")
