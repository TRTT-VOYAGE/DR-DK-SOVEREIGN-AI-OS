#!/usr/bin/env python3
"""Offline structural validator for the TRTT LOOP contracts. No network or writes."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PHASES = ["CONNECT", "PLAN", "BUILD", "CHECK", "VERIFY", "REPORT", "REPEAT"]
REQUIRED = [
    "architecture/README.md", "architecture/lifecycle.md", "architecture/state-machine.mmd",
    "architecture/execution-state-machine.json", "continuity/README.md", "continuity/adapter-contract.json",
    "phases/README.md", *[f"phases/{i:02d}-{name.lower()}.json" for i, name in enumerate(PHASES, 1)],
    "schemas/task-envelope.schema.json", "schemas/phase-result.schema.json",
    "schemas/execution-state.schema.json", "policies/stop-hold-policy.json",
    "policies/retry-policy.json", "adapters/adapter-contract.json",
    "examples/task-envelope.example.json", "examples/completed-session.example.json",
    "../integrations/diamond-king-assistant-bridge.json",
]
def load(path):
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)
def validate():
    errors = []
    for rel in REQUIRED:
        if not (ROOT / rel).is_file():
            errors.append(f"missing required structure file: {rel}")
    if errors:
        return errors
    contract = load(ROOT / "contract.json")
    if contract.get("id") != "loop":
        errors.append("LOOP module contract ID mismatch")
    if contract.get("execution_contract") != "loop-boss/loop/TRTT-LOOP-EXECUTION-CONTRACT.md":
        errors.append("execution contract path mismatch")
    phase_files = sorted((ROOT / "phases").glob("[0-9][0-9]-*.json"))
    phase_data = [load(p) for p in phase_files]
    if [p.get("id") for p in phase_data] != PHASES:
        errors.append("phase order/IDs mismatch")
    if [p.get("sequence") for p in phase_data] != list(range(1, 8)):
        errors.append("phase sequence numbers mismatch")
    task = load(ROOT / "schemas/task-envelope.schema.json")
    mandatory = {"task_id", "idempotency_key", "authorization_ref", "repository", "allowed_paths", "acceptance_criteria", "requested_by"}
    if not mandatory.issubset(set(task.get("required", []))):
        errors.append("task envelope schema missing mandatory authorization/scope fields")
    result = load(ROOT / "schemas/phase-result.schema.json")
    expected_status = ["PASS", "FAIL", "NOT TESTED", "NOT VERIFIED", "BLOCKED", "TODO", "HOLD", "WAITING FOR OWNER"]
    if result.get("properties", {}).get("status", {}).get("enum") != expected_status:
        errors.append("phase result status vocabulary mismatch")
    retry = load(ROOT / "policies/retry-policy.json")
    if retry.get("max_attempts_per_phase", 99) > 3 or retry.get("idempotency_required") is not True:
        errors.append("retry policy is unbounded or not idempotent")
    adapter = load(ROOT / "adapters/adapter-contract.json")
    for capability in ["merge", "self_approval", "force_push", "branch_delete", "default_branch_write", "secret_export", "deployment", "unbounded_fanout"]:
        if capability not in adapter.get("forbidden_capabilities", []):
            errors.append(f"adapter must forbid {capability}")
    example = load(ROOT / "examples/task-envelope.example.json")
    if example.get("requested_by") != "LOOP_BOSS":
        errors.append("example task must originate from LOOP_BOSS")
    if contract.get("authority", {}).get("assistant_may_merge") is not False:
        errors.append("assistant merge authority must remain false")
    if contract.get("status") != "DOCUMENTED_DESIGN":
        errors.append("TRTT LOOP must remain documented design until runtime evidence exists")
    machine = load(ROOT / "architecture/execution-state-machine.json")
    if machine.get("initial_state") != "CONNECT":
        errors.append("execution state machine initial state mismatch")
    if not any(t.get("from") == "NEXT_TASK_READY" and t.get("to") == "CONNECT" for t in machine.get("transitions", [])):
        errors.append("new task must return through CONNECT")
    continuity = load(ROOT / "continuity/adapter-contract.json")
    if continuity.get("continuity_engine") != "ONE CONTINUOUS WORK CYCLE":
        errors.append("continuity engine connection missing")
    if continuity.get("runtime") != "NOT_IMPLEMENTED":
        errors.append("continuity adapter must not claim runtime")
    if set(continuity.get("phase_checkpoint_mapping", {})) != set(PHASES):
        errors.append("continuity adapter must map all seven phases")
    if not any("exact head SHA" in rule for rule in continuity.get("checkpoint_rules", [])):
        errors.append("exact head SHA checkpoint rule missing")
    bridge = load(ROOT / "../integrations/diamond-king-assistant-bridge.json")
    if bridge.get("status") != "CONTRACT_ONLY_NOT_RUNTIME_CONNECTED":
        errors.append("assistant bridge must not claim live runtime connection")
    if bridge.get("trigger", {}).get("starts_background_work") is not False:
        errors.append("master trigger must not start background work")
    if bridge.get("trigger", {}).get("grants_new_permissions") is not False:
        errors.append("master trigger must not grant new permissions")
    if bridge.get("safety", {}).get("assistant_merge") is not False:
        errors.append("assistant bridge must forbid assistant merge")
    if bridge.get("actors", {}).get("controller", {}).get("id") != "LOOP BOSS":
        errors.append("LOOP BOSS must remain the controller")
    if bridge.get("actors", {}).get("executor", {}).get("id") != "TRTT LOOP":
        errors.append("TRTT LOOP must remain the executor")
    return errors
if __name__ == "__main__":
    problems = validate()
    if problems:
        print("TRTT LOOP STRUCTURE: FAIL")
        for problem in problems:
            print(f"- {problem}")
        sys.exit(1)
    print("TRTT LOOP STRUCTURE: PASS")
    print("7 phases, schemas, policies, adapters, assistant bridge and examples validated (offline).")
