#!/usr/bin/env python3
"""Fail-closed validator for the public Godown promotion batch-01 evidence ledger."""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

BATCH_PATH = Path(__file__).resolve().parents[2] / "governance" / "registry" / "godown-promotion-batch-01.json"
EXPECTED_REPOSITORIES = [
    "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",
    "TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-",
    None,  # Restricted private source: identity intentionally redacted.
    "TRTT-VOYAGE/TRTT-Voyage-Publishing-Website",
    "TRTT-VOYAGE/DR-DK-SAAS-NEW",
    "TRTT-VOYAGE/Premium-blogger-templates",
    "TRTT-VOYAGE/firecrawl",
    "TRTT-VOYAGE/last30days-skill",
    "TRTT-VOYAGE/agent-browser",
    "TRTT-VOYAGE/n8n",
]
REQUIRED_REVIEW_FIELDS = (
    "license_review",
    "provenance_review",
    "dependency_review",
    "security_privacy_review",
    "duplicate_destination_review",
)


def is_sha(value: Any) -> bool:
    return isinstance(value, str) and len(value) == 40 and all(c in "0123456789abcdef" for c in value)


def validate_batch(data: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    if data.get("schema_version") != "1.0.0":
        errors.append("schema_version must be 1.0.0")
    if data.get("batch_id") != "GODOWN-PROMOTION-BATCH-01":
        errors.append("batch_id must identify promotion batch 01")

    snapshot = data.get("source_snapshot", {})
    if snapshot.get("repository") != "TRTT-VOYAGE/DK-IDEAS-GODOWN":
        errors.append("source snapshot repository is invalid")
    if not is_sha(snapshot.get("current_main_sha")):
        errors.append("source current_main_sha must be a full SHA")
    if not is_sha(snapshot.get("registry_blob_sha")):
        errors.append("source registry_blob_sha must be a full SHA")

    policy = data.get("policy", {})
    if policy.get("code_copying_enabled") is not False:
        errors.append("code copying must remain disabled")
    if policy.get("automatic_transfer_enabled") is not False:
        errors.append("automatic transfer must remain disabled")
    if policy.get("owner_approval_required") is not True:
        errors.append("owner approval must remain required")
    if policy.get("private_source_content_access") is not False:
        errors.append("private source content access must remain false")

    candidates = data.get("candidates")
    if not isinstance(candidates, list) or len(candidates) != 10:
        return errors + ["batch must contain exactly ten candidate records"]

    ids: set[str] = set()
    repositories: set[str] = set()
    for index, item in enumerate(candidates):
        prefix = f"candidate[{index}]"
        if not isinstance(item, dict):
            errors.append(f"{prefix} must be an object")
            continue
        expected_id = f"GODOWN-{index + 1:02d}"
        if item.get("candidate_id") != expected_id:
            errors.append(f"{prefix} must be {expected_id}")
        if item.get("candidate_id") in ids:
            errors.append(f"{prefix} duplicate candidate_id")
        ids.add(item.get("candidate_id"))

        expected_repo = EXPECTED_REPOSITORIES[index]
        if expected_repo is None:
            if item.get("identity_redacted") is not True:
                errors.append("candidate 03 private identity must be redacted")
            if item.get("repository_identity") != "REDACTED_PRIVATE_SOURCE":
                errors.append("candidate 03 must use the redacted identity marker")
            forbidden = ("repository", "repository_id", "source_head_sha", "upstream", "evidence")
            if any(key in item for key in forbidden):
                errors.append("candidate 03 must not expose repository identifiers, SHAs or file evidence")
            if item.get("visibility") != "private":
                errors.append("candidate 03 must retain private visibility classification")
        else:
            if item.get("repository") != expected_repo:
                errors.append(f"{prefix} repository does not match the canonical batch order")
            if item.get("repository") in repositories:
                errors.append(f"{prefix} duplicate repository")
            repositories.add(item.get("repository"))
            if not is_sha(item.get("source_head_sha")):
                errors.append(f"{prefix} source_head_sha must be pinned")

        source_class = item.get("source_class")
        if source_class not in ("first_party", "fork"):
            errors.append(f"{prefix} source_class is invalid")
        if item.get("decision") != "HOLD":
            errors.append(f"{prefix} must remain HOLD until separately approved")
        if item.get("transfer_status") != "NOT_TRANSFERRED":
            errors.append(f"{prefix} must remain NOT_TRANSFERRED")
        if item.get("owner_approval") is not False:
            errors.append(f"{prefix} must not claim owner approval")
        if item.get("transfer_files") != []:
            errors.append(f"{prefix} transfer_files must remain empty")

        for field in REQUIRED_REVIEW_FIELDS:
            if not isinstance(item.get(field), str) or not item[field]:
                errors.append(f"{prefix} {field} must have an explicit evidence state")

        if source_class == "fork":
            upstream = item.get("upstream", {})
            if not isinstance(upstream, dict) or not upstream.get("repository"):
                errors.append(f"{prefix} fork must record its upstream parent")
            elif not is_sha(upstream.get("head_sha")):
                errors.append(f"{prefix} upstream head SHA must be pinned")
            if upstream.get("comparison_status") != "identical":
                errors.append(f"{prefix} fork comparison must be explicitly recorded")
            if upstream.get("ahead_by") != 0 or upstream.get("behind_by") != 0:
                errors.append(f"{prefix} fork comparison counts are inconsistent with identical status")
        elif expected_repo is not None and item.get("fork") is not False:
            errors.append(f"{prefix} first-party candidate must not be marked as a fork")

    summary = data.get("summary", {})
    if summary.get("candidate_count") != 10:
        errors.append("summary.candidate_count must be 10")
    if summary.get("first_party_count") != 5 or summary.get("fork_count") != 5:
        errors.append("summary class counts must be five first-party and five forks")
    if summary.get("hold_count") != 10 or summary.get("approved_count") != 0:
        errors.append("summary must show ten HOLD and zero approved")
    if summary.get("transferred_count") != 0 or summary.get("source_files_copied") != 0:
        errors.append("summary must show zero transfers and zero copied source files")

    # The private candidate identity must never be copied into this public evidence artifact.
    serialized = json.dumps(data, sort_keys=True).upper()
    if "PRIVATE-VAULT" in serialized:
        errors.append("private repository identity leaked into public batch evidence")

    return errors


def main() -> int:
    try:
        data = json.loads(BATCH_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(f"FAIL: unable to read batch ledger: {exc}")
        return 1
    errors = validate_batch(data)
    if errors:
        for error in errors:
            print(f"FAIL: {error}")
        return 1
    print("PASS: 10 batch-01 candidates; all HOLD; zero approvals, transfers or copied source files.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
