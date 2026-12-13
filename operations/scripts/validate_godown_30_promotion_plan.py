#!/usr/bin/env python3
"""Validate the non-executable 30-resource Godown promotion blueprint."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PLAN = ROOT / "governance" / "registry" / "godown-30-resource-promotion-plan.json"


def validate() -> list[str]:
    data = json.loads(PLAN.read_text(encoding="utf-8"))
    errors: list[str] = []
    candidates = data.get("candidates", [])
    summary = data.get("summary", {})
    policy = data.get("policy", {})

    if data.get("status") != "BLUEPRINT_ONLY_NOT_APPROVED":
        errors.append("status must remain BLUEPRINT_ONLY_NOT_APPROVED")
    if len(candidates) != 30 or summary.get("candidate_count") != 30:
        errors.append("exactly 30 candidates are required")
    if len({c.get("repository_id") for c in candidates}) != 30:
        errors.append("repository IDs must be unique")
    if len({c.get("repository") for c in candidates}) != 30:
        errors.append("repository names must be unique")
    if [sum(c.get("batch") == b for c in candidates) for b in (1, 2, 3)] != [10, 10, 10]:
        errors.append("batches 1, 2, and 3 must each contain 10 candidates")
    if summary.get("approved_count") != 0 or summary.get("transferred_count") != 0:
        errors.append("blueprint must not claim approvals or transfers")
    if policy.get("code_copying_enabled") is not False:
        errors.append("code copying must remain disabled")
    if policy.get("automatic_transfer_enabled") is not False:
        errors.append("automatic transfer must remain disabled")
    if policy.get("owner_approval_required") is not True or policy.get("per_resource_approval_required") is not True:
        errors.append("per-resource Owner approval must remain required")
    if data.get("transfer_payloads") != []:
        errors.append("no executable transfer payloads are allowed in blueprint")
    for item in candidates:
        if item.get("decision") != "HOLD" or item.get("transfer_status") != "NOT_TRANSFERRED":
            errors.append(f"{item.get('repository')}: candidate must remain HOLD / NOT_TRANSFERRED")
        if item.get("owner_approval") is not False:
            errors.append(f"{item.get('repository')}: owner approval must remain false")
        if item.get("security_review") != "NOT_TESTED" or item.get("dependency_review") != "NOT_TESTED":
            errors.append(f"{item.get('repository')}: security/dependency review cannot be overstated")
        if item.get("duplicate_status") == "DUPLICATE_EXISTS" and item.get("proposed_promotion_mode") != "NO_DUPLICATE_REFERENCE":
            errors.append(f"{item.get('repository')}: duplicate must not be re-imported")
        if item.get("rights_gate") in {"BLOCKED_MISSING_LICENSE", "BLOCKED_PROPRIETARY", "BLOCKED_COMMERCIAL_TERMS"} and item.get("decision") != "HOLD":
            errors.append(f"{item.get('repository')}: rights blocker must remain HOLD")
    return errors


if __name__ == "__main__":
    problems = validate()
    if problems:
        for problem in problems:
            print(f"FAIL: {problem}")
        raise SystemExit(1)
    print("PASS: 30 candidates, 3 batches, all HOLD, zero approvals/transfers, no copy/automation.")
