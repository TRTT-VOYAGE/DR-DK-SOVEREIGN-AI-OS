#!/usr/bin/env python3
"""Validate manual recovery routes against the Four-Pillar K4 topology."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PLAYBOOK_PATH = ROOT / "recovery-playbook.json"
CONTRACT_PATH = ROOT / "four-pillar-resilience.json"
EXPECTED_FIELDS = {"task_id", "repository", "branch", "head_sha", "evidence_ref", "verified_at"}
EXPECTED_HOLDS = {
    "checkpoint_missing",
    "checkpoint_stale",
    "repository_or_branch_identity_mismatch",
    "evidence_missing_or_invalid",
    "owner_authorization_missing",
}

def validate(playbook, contract):
    errors = []
    if not isinstance(playbook, dict) or not isinstance(contract, dict):
        return ["playbook and contract must be JSON objects"]
    if playbook.get("schema_version") != "1.0.0":
        errors.append("unsupported playbook schema")
    if playbook.get("status") != "MANUAL_RECOVERY_DESIGN_ONLY":
        errors.append("playbook must remain MANUAL_RECOVERY_DESIGN_ONLY")
    if playbook.get("parent_merge_commit") != "2af602da0855ff51bab0cd0fa34824f7c96de26c":
        errors.append("parent merge commit provenance mismatch")

    nodes = {item.get("id") for item in contract.get("nodes", []) if isinstance(item, dict)}
    links = {}
    for item in contract.get("links", []):
        if isinstance(item, dict):
            key = item.get("id")
            links[key] = {item.get("from"), item.get("to")}
    if len(nodes) != 4 or len(links) != 6:
        errors.append("source contract must define four pillars and six links")

    policy = playbook.get("recovery_policy")
    if not isinstance(policy, dict):
        return errors + ["recovery_policy must be an object"]
    if policy.get("mode") != "MANUAL_GATED":
        errors.append("recovery mode must be MANUAL_GATED")
    for flag in ("automatic_failover", "automatic_resume"):
        if policy.get(flag) is not False:
            errors.append(f"{flag} must remain false")
    if policy.get("resume_requires_owner_approval") is not True:
        errors.append("resume must require Owner approval")
    if policy.get("runtime") != "NOT_IMPLEMENTED":
        errors.append("runtime must remain NOT_IMPLEMENTED")
    if set(policy.get("checkpoint_required_fields", [])) != EXPECTED_FIELDS:
        errors.append("checkpoint must require all exact identity/evidence fields")
    if not EXPECTED_HOLDS.issubset(set(policy.get("hold_conditions", []))):
        errors.append("all fail-closed HOLD conditions are required")

    scenarios = playbook.get("failure_scenarios")
    if not isinstance(scenarios, list):
        return errors + ["failure_scenarios must be an array"]
    expected_ids = {f"EDGE:{edge_id}" for edge_id in links} | {f"PILLAR:{node}" for node in nodes}
    scenario_ids = [item.get("scenario_id") for item in scenarios if isinstance(item, dict)]
    if len(scenarios) != 10 or len(scenario_ids) != 10 or len(set(scenario_ids)) != 10:
        errors.append("exactly ten unique failure scenarios are required")
    if set(scenario_ids) != expected_ids:
        errors.append("scenarios must cover all six edge failures and four pillar outages")

    for item in scenarios:
        if not isinstance(item, dict):
            errors.append("each scenario must be an object")
            continue
        route = item.get("route")
        if not isinstance(route, list) or len(route) < 2 or len(route) != len(set(route)):
            errors.append(f"{item.get('scenario_id')}: route must contain at least two unique pillars")
            continue
        if any(node not in nodes for node in route):
            errors.append(f"{item.get('scenario_id')}: route contains an unknown pillar")
            continue
        if item.get("recovery_action") != "MARK_DEGRADED_AND_PRESERVE_HISTORY":
            errors.append(f"{item.get('scenario_id')}: failure history must be preserved")
        if item.get("resume_action") != "HOLD_UNTIL_OWNER_GATE_PASSES":
            errors.append(f"{item.get('scenario_id')}: resume must remain gated")

        if item.get("failure_type") == "EDGE":
            failed = item.get("failed_edge_id")
            if failed not in links:
                errors.append(f"{item.get('scenario_id')}: unknown failed edge")
                continue
            for left, right in zip(route, route[1:]):
                pair = {left, right}
                if pair == links[failed]:
                    errors.append(f"{item.get('scenario_id')}: alternate route traverses failed edge")
                if not any(pair == endpoints for endpoints in links.values()):
                    errors.append(f"{item.get('scenario_id')}: route uses a non-existent edge")
        elif item.get("failure_type") == "PILLAR":
            failed = item.get("failed_node_id")
            if failed not in nodes:
                errors.append(f"{item.get('scenario_id')}: unknown failed pillar")
                continue
            if failed in route:
                errors.append(f"{item.get('scenario_id')}: route includes unavailable pillar")
            for left, right in zip(route, route[1:]):
                if not any({left, right} == endpoints for endpoints in links.values()):
                    errors.append(f"{item.get('scenario_id')}: route uses a non-existent edge")
        else:
            errors.append(f"{item.get('scenario_id')}: failure_type must be EDGE or PILLAR")
    return errors

def main():
    playbook = json.loads(PLAYBOOK_PATH.read_text(encoding="utf-8"))
    contract = json.loads(CONTRACT_PATH.read_text(encoding="utf-8"))
    errors = validate(playbook, contract)
    if errors:
        print("FOUR-PILLAR RECOVERY PLAYBOOK: FAIL")
        print("\n".join("- " + item for item in errors))
        raise SystemExit(1)
    print("FOUR-PILLAR RECOVERY PLAYBOOK: PASS")
    print("All 6 edge-failure and 4 pillar-outage routes are valid.")
    print("Recovery remains manual, evidence-gated and Owner-approved; runtime is NOT_IMPLEMENTED.")

if __name__ == "__main__":
    main()
