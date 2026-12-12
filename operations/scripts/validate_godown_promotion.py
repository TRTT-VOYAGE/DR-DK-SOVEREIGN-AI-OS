#!/usr/bin/env python3
"""Validate the Godown-to-OS-AI promotion gate manifest.

This validates governance metadata only. It does not copy, execute, or approve
third-party source code.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

MANIFEST_PATH = Path(__file__).resolve().parents[1] / "registry" / "godown-promotion-intake.json"
EXPECTED_SOURCE = "TRTT-VOYAGE/DK-IDEAS-GODOWN"
REQUIRED_GATES = ("license_review", "provenance_review", "security_review")


def validate_manifest(data: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    if data.get("schema_version") != "1.0.0":
        errors.append("schema_version must be 1.0.0")

    source = data.get("source_snapshot", {})
    if source.get("repository") != EXPECTED_SOURCE:
        errors.append(f"source repository must be {EXPECTED_SOURCE}")
    if not isinstance(source.get("commit"), str) or len(source["commit"]) != 40:
        errors.append("source commit must be a full 40-character SHA")
    if not isinstance(source.get("registry_blob_sha"), str) or len(source["registry_blob_sha"]) != 40:
        errors.append("source registry blob SHA must be a full 40-character SHA")

    policy = data.get("policy", {})
    if policy.get("code_copying_enabled") is not False:
        errors.append("code_copying_enabled must remain false")
    if policy.get("automatic_transfer_enabled") is not False:
        errors.append("automatic_transfer_enabled must remain false")
    if policy.get("owner_approval_required") is not True:
        errors.append("owner_approval_required must remain true")

    candidates = data.get("candidates")
    if not isinstance(candidates, list):
        return errors + ["candidates must be a list"]

    ids: set[str] = set()
    repos: set[str] = set()
    approved = 0
    transferred = 0

    for index, item in enumerate(candidates):
        prefix = f"candidate[{index}]"
        if not isinstance(item, dict):
            errors.append(f"{prefix} must be an object")
            continue
        repo = item.get("repository")
        rid = item.get("repository_id")
        if not isinstance(repo, str) or not repo.startswith("TRTT-VOYAGE/"):
            errors.append(f"{prefix} repository must be inside TRTT-VOYAGE")
        if not isinstance(rid, str) or not rid:
            errors.append(f"{prefix} repository_id is required")
        if repo in repos:
            errors.append(f"{prefix} duplicate repository: {repo}")
        if rid in ids:
            errors.append(f"{prefix} duplicate repository_id: {rid}")
        repos.add(repo)
        ids.add(rid)

        decision = item.get("decision")
        status = item.get("transfer_status")
        if decision == "APPROVED FOR IMPLEMENTATION":
            approved += 1
        if status == "TRANSFERRED":
            transferred += 1
            if decision != "APPROVED FOR IMPLEMENTATION":
                errors.append(f"{prefix} transferred without approved decision")
            if item.get("reuse_decision") != "APPROVED":
                errors.append(f"{prefix} transferred without reuse approval")
            for gate in REQUIRED_GATES:
                if item.get(gate) != "PASS":
                    errors.append(f"{prefix} transferred while {gate} is not PASS")
            if item.get("owner_approval") is not True:
                errors.append(f"{prefix} transferred without owner approval")
            if not isinstance(item.get("transfer_commit"), str) or len(item["transfer_commit"]) != 40:
                errors.append(f"{prefix} transferred without a full transfer_commit SHA")
            paths = item.get("transfer_paths")
            if not isinstance(paths, list) or not paths:
                errors.append(f"{prefix} transferred without transfer_paths")
        elif status != "NOT_TRANSFERRED":
            errors.append(f"{prefix} transfer_status must be NOT_TRANSFERRED or TRANSFERRED")

        if decision == "HOLD" and status != "NOT_TRANSFERRED":
            errors.append(f"{prefix} HOLD decision cannot be transferred")

    summary = data.get("summary", {})
    if summary.get("candidate_count") != len(candidates):
        errors.append("summary.candidate_count does not match candidates")
    if summary.get("approved_count") != approved:
        errors.append("summary.approved_count does not match approved candidates")
    if summary.get("transferred_count") != transferred:
        errors.append("summary.transferred_count does not match transferred candidates")
    if data.get("transfer_payloads") != []:
        errors.append("transfer_payloads must remain empty in the metadata-only intake")

    return errors


def main() -> int:
    try:
        data = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(f"FAIL: unable to read manifest: {exc}")
        return 1
    errors = validate_manifest(data)
    if errors:
        for error in errors:
            print(f"FAIL: {error}")
        return 1
    print(
        f"PASS: {len(data['candidates'])} candidates; "
        "metadata-only intake; zero unapproved transfers."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
