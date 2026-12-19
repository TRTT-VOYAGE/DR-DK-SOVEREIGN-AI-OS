#!/usr/bin/env python3
"""Offline Spider Web Loop contract validator; no network access or writes."""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load(path):
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


def validate():
    errors = []
    contract = load(ROOT / "contract.json")
    policy = load(ROOT / "policies" / "loop-policy.json")
    schema = load(ROOT / "schemas" / "spider-task.schema.json")
    expected = [
        "SPIDER_WEB_SELECT",
        "LOOP_BOSS_GATE",
        "GUP_PLAN_PREFLIGHT",
        "RESOLVE_SINGLE_OWNING_HUB",
        "LOOP_BOSS_ACCEPT_TASK_ENVELOPE",
        "TRTT_LOOP_CONNECT",
        "TRTT_LOOP_PLAN",
        "TRTT_LOOP_BUILD",
        "TRTT_LOOP_CHECK",
        "TRTT_LOOP_VERIFY",
        "TRTT_LOOP_REPORT",
        "OWNER_REVIEW_MERGE",
        "VERIFY_MERGE",
        "RETURN_TO_SPIDER_WEB",
    ]
    if contract.get("id") != "TRTT-SPIDER-GUP-LOOP-001":
        errors.append("contract ID mismatch")
    if contract.get("status") != "DOCUMENTED_INTERFACE_ONLY":
        errors.append("runtime boundary changed")
    if contract.get("sequence") != expected:
        errors.append("cycle sequence mismatch")
    if contract.get("human_owner") != "ABU TAHER":
        errors.append("Owner identity mismatch")
    safety = contract.get("safety", {})
    for key in (
        "assistant_self_approval", "assistant_merge",
        "direct_default_branch_write", "force_push", "branch_deletion",
        "security_prs", "mother_prs", "background_execution",
        "unbounded_repeat", "silent_fanout", "automatic_permission_renewal",
    ):
        if safety.get(key) is not False:
            errors.append(f"safety.{key} must be false")
    if len(contract.get("exclusions", [])) < 3:
        errors.append("permanent exclusions incomplete")
    if contract.get("readiness", {}).get("production_readiness") != "NOT_CLAIMED":
        errors.append("production readiness must not be claimed")
    if "merge_commit_sha" not in contract.get("merge_return_required_fields", []):
        errors.append("verified merge SHA required")
    freshness = schema.get("properties", {}).get("freshness_status", {}).get("enum", [])
    if "FRESH" not in freshness:
        errors.append("freshness enum missing")
    if "STALE" not in freshness:
        errors.append("stale freshness state missing")
    if "automatic_permission_renewal" not in policy.get("forbidden", []):
        errors.append("permission renewal must be forbidden")
    if "assistant_merge" not in policy.get("forbidden", []):
        errors.append("assistant merge must be forbidden")
    return errors


if __name__ == "__main__":
    errors = validate()
    if errors:
        print("SPIDER WEB LOOP: FAIL")
        for error in errors:
            print("- " + error)
        sys.exit(1)
    print("SPIDER WEB LOOP: PASS")
    print("Cycle contract, gates, safety boundaries and evidence schema validated.")
