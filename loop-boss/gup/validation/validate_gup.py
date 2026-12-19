#!/usr/bin/env python3
"""Offline GUP structure and policy validator; no network access or writes."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def load(name):
    with (ROOT / name).open(encoding="utf-8") as handle:
        return json.load(handle)

def validate():
    errors = []
    contract = load("contract.json")
    policy = load("policies/gup-policy.json")
    lifecycle = load("lifecycle/state-machine.json")
    plan_schema = load("schemas/gup-task-plan.schema.json")
    evidence_schema = load("schemas/preflight-evidence.schema.json")
    example = load("examples/task-plan.example.json")

    if contract.get("id") != "gup":
        errors.append("contract id mismatch")
    if contract.get("dependencies") != ["registry", "spider-web", "governance"]:
        errors.append("GUP dependencies must match the 12-part module graph")
    if contract.get("status") != "STRUCTURED_DESIGN_WITH_OFFLINE_VALIDATOR":
        errors.append("unexpected GUP readiness claim")
    safety = contract.get("safety", {})
    for key in ("assistant_self_approval", "assistant_merge", "direct_default_branch_write",
                "force_push", "branch_deletion", "security_prs", "mother_prs",
                "background_execution", "unbounded_repeat", "silent_fanout",
                "automatic_permission_renewal", "cross_hub_data_access_by_implication"):
        if safety.get(key) is not False:
            errors.append(f"safety.{key} must be false")
    if contract.get("authority", {}).get("human_owner") != "ABU TAHER":
        errors.append("human Owner mismatch")
    if contract.get("authority", {}).get("assistant_may_merge") is not False:
        errors.append("assistant merge must remain false")
    if len(contract.get("exclusions", [])) < 3:
        errors.append("permanent exclusions incomplete")

    states = lifecycle.get("states", [])
    if lifecycle.get("initial_state") != "INTAKE" or "LOOP_BOSS_ACCEPTANCE" not in states:
        errors.append("lifecycle missing initial or Owner control gate")
    if lifecycle.get("runtime") != "NOT_IMPLEMENTED":
        errors.append("runtime must remain NOT_IMPLEMENTED")
    transitions = lifecycle.get("transitions", [])
    if not any(t.get("from") == "LOOP_BOSS_ACCEPTANCE" and t.get("to") == "TRTT_LOOP_HANDOFF" for t in transitions):
        errors.append("explicit LOOP BOSS acceptance transition missing")
    if any(t.get("from") == "PLAN_DESIGN" and t.get("to") == "TRTT_LOOP_HANDOFF" for t in transitions):
        errors.append("GUP must not bypass LOOP BOSS acceptance")

    required_plan = {"task_id", "authorization_ref", "candidate_ref", "owning_hub_id",
                     "canonical_repository", "base_branch", "base_sha", "allowed_paths",
                     "purpose", "acceptance_criteria", "expected_checks", "stop_conditions",
                     "duplicate_scan", "licence_provenance", "dependencies", "plan_status"}
    if not required_plan.issubset(set(plan_schema.get("required", []))):
        errors.append("task-plan schema missing mandatory fields")
    if plan_schema.get("additionalProperties") is not False:
        errors.append("task-plan schema must reject undeclared fields")
    if "overall_status" not in evidence_schema.get("required", []):
        errors.append("preflight evidence schema missing overall status")
    if example.get("plan_status") != "PROPOSED" or not example.get("task_id", "").startswith("SYNTHETIC-"):
        errors.append("example must be explicitly synthetic and proposal-only")
    if example.get("base_sha") == "": 
        errors.append("synthetic example base SHA missing")
    forbidden = set(policy.get("forbidden", []))
    for item in ("assistant_merge", "assistant_self_approval", "automatic_permission_renewal",
                 "background_dispatch", "silent_fanout"):
        if item not in forbidden:
            errors.append(f"policy must forbid {item}")
    if policy.get("execution_gate", "").find("LOOP BOSS") < 0:
        errors.append("LOOP BOSS acceptance gate missing")
    return errors

if __name__ == "__main__":
    problems = validate()
    if problems:
        print("GUP STRUCTURE: FAIL")
        for problem in problems:
            print("- " + problem)
        raise SystemExit(1)
    print("GUP STRUCTURE: PASS")
    print("Plan schema, evidence schema, lifecycle, policy and authority boundaries validated.")
