#!/usr/bin/env python3
"""Offline LOOP BOSS structure validator; performs no network or writes."""
import json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
EXPECTED = ["architecture","control-plane","registry","spider-web","gup","loop","checks","build","evidence","integrations","governance","tests"]
FORBIDDEN = {"assistant_self_approval": False, "assistant_merge": False, "direct_default_branch_writes": False, "force_push": False, "branch_deletion": False, "production_deployment": False}
EXPECTED_FIRST_STEP_CHECKS = [
    "source_identity",
    "owner_authorization",
    "repository_identity_and_access",
    "bounded_scope_and_allowed_paths",
    "existing_work_and_duplicate_check",
    "dependencies_and_base_freshness",
    "privacy_security_and_provenance",
    "observable_acceptance_criteria",
    "test_authorization_and_restrictions",
    "idempotency_and_lineage",
]
EXPECTED_CHECK_STATUSES = ["PASS", "FAIL", "BLOCKED", "HOLD", "NOT TESTED", "NOT VERIFIED"]
EXPECTED_OVERALL_STATUSES = ["PASS", "FAIL", "BLOCKED", "HOLD"]
EXPECTED_GATE_ORDER = [
    "first_step_gate", "master_bridge", "big_bridge", "medium_bridge",
    "small_bridge", "ladder", "spider_web", "compound_growth", "loop_return",
]
def read_json(path):
    with path.open(encoding="utf-8") as handle: return json.load(handle)
def validate():
    errors = []
    mp = ROOT / "manifest.json"
    if not mp.is_file(): return ["manifest.json missing"]
    manifest = read_json(mp)
    if manifest.get("structure_id") != "TRTT-LOOP-BOSS-STRUCTURE-001": errors.append("unexpected structure_id")
    if manifest.get("status") != "STRUCTURE_SPECIFICATION_NOT_RUNTIME_PROOF": errors.append("runtime-proof boundary status changed")
    modules = manifest.get("modules")
    if not isinstance(modules, list) or len(modules) != 12: return errors + ["exactly twelve modules required"]
    ids = [m.get("id") for m in modules]
    if ids != EXPECTED: errors.append("module IDs/order mismatch")
    if len(set(ids)) != len(ids): errors.append("module IDs are not unique")
    known = set(ids)
    for m in modules:
        mid = m.get("id", "<missing>")
        for field in ("readme", "contract"):
            rel = m.get(field)
            if not isinstance(rel, str) or not (ROOT.parent / rel).is_file(): errors.append(f"{mid}: missing {field}: {rel}")
        for dep in m.get("dependencies", []):
            if dep not in known: errors.append(f"{mid}: unknown dependency {dep}")
        cp = ROOT.parent / m.get("contract", "")
        if cp.is_file():
            c = read_json(cp)
            if c.get("id") != mid: errors.append(f"{mid}: contract ID mismatch")
            if c.get("dependencies") != m.get("dependencies"): errors.append(f"{mid}: dependency mismatch")
            if c.get("status") in {"PASS", "LIVE", "PRODUCTION_READY"}: errors.append(f"{mid}: unsupported runtime/pass claim")
    # Dependency graph must be acyclic so the hand-off order is executable.
    graph = {m["id"]: m.get("dependencies", []) for m in modules}
    visiting, visited = set(), set()
    def visit(node):
        if node in visiting:
            errors.append(f"dependency cycle detected at {node}")
            return
        if node in visited:
            return
        visiting.add(node)
        for dependency in graph.get(node, []):
            visit(dependency)
        visiting.remove(node)
        visited.add(node)
    for node in graph:
        visit(node)
    authority = manifest.get("authority", {})
    for key, value in FORBIDDEN.items():
        if authority.get(key) is not value: errors.append(f"authority.{key} must be {value}")
    if authority.get("owner_reviews_and_merges") is not True: errors.append("Owner review/merge authority missing")
    if manifest.get("owner", {}).get("human") != "ABU TAHER": errors.append("human Owner identity mismatch")
    if manifest.get("owner", {}).get("assistant") != "DIAMOND KING ASSISTANT": errors.append("assistant identity mismatch")
    if manifest.get("owner", {}).get("assistant_may_merge") is not False: errors.append("assistant merge permission must remain false")
    # First-Step Gate must fail closed and must never grant mutation authority.
    gate_path = ROOT / "control-plane" / "contract.json"
    if not gate_path.is_file():
        errors.append("control-plane contract missing for First-Step Gate")
    else:
        gate = read_json(gate_path).get("first_step_gate", {})
        if gate.get("required_checks") != EXPECTED_FIRST_STEP_CHECKS:
            errors.append("First-Step Gate required checks/order mismatch")
        if gate.get("check_status_values") != EXPECTED_CHECK_STATUSES:
            errors.append("First-Step Gate check status vocabulary mismatch")
        if gate.get("overall_status_values") != EXPECTED_OVERALL_STATUSES:
            errors.append("First-Step Gate overall status vocabulary mismatch")
        if gate.get("gate_order") != EXPECTED_GATE_ORDER:
            errors.append("First-Step Gate stage order mismatch")
        if gate.get("bridge_requires_overall_pass") is not True:
            errors.append("Bridge must require an overall First-Step Gate PASS")
        if gate.get("pass_grants_write_authority") is not False:
            errors.append("First-Step Gate PASS must not grant write authority")
        if gate.get("fail_closed") is not True:
            errors.append("First-Step Gate must fail closed")
        if gate.get("runtime_status") != "CONTRACT_AND_OFFLINE_VALIDATION_ONLY":
            errors.append("First-Step Gate runtime boundary must remain explicit")
        transitions = gate.get("transition_rules", {})
        if set(transitions) != set(EXPECTED_OVERALL_STATUSES):
            errors.append("First-Step Gate transition rules are incomplete")
        if len(gate.get("revalidate_on", [])) < 6:
            errors.append("First-Step Gate revalidation triggers are incomplete")
    if len(manifest.get("exclusions", [])) < 3: errors.append("permanent exclusions incomplete")
    return errors
if __name__ == "__main__":
    problems = validate()
    if problems:
        print("LOOP BOSS STRUCTURE: FAIL")
        for p in problems: print(f"- {p}")
        sys.exit(1)
    print("LOOP BOSS STRUCTURE: PASS")
    print("12 modules, contracts, dependencies, authority boundaries and First-Step Gate validated.")
