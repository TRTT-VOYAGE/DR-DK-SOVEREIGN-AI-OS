#!/usr/bin/env python3
"""Validate the DR-DK repository inventory and engine integration map."""
from __future__ import annotations
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
def load(path):
    return json.loads(path.read_text(encoding="utf-8"))
def validate(registry, engine_map):
    errors = []
    if not isinstance(registry, dict):
        return ["registry must be an object"]
    if not isinstance(engine_map, dict):
        return ["engine_map must be an object"]
    records = registry.get("repository_records")
    if not isinstance(records, list):
        return ["repository_records must be an array"]
    if any(not isinstance(record, dict) for record in records):
        return ["repository_records must contain only objects"]
    names = [r.get("repository") for r in records]
    ids = [r.get("repository_id") for r in records]
    reconciliation = registry.get("inventory_reconciliation", {})
    expected_count = reconciliation.get("live_search_result_count")
    if registry.get("inventory_complete") is not True:
        errors.append("inventory must be reconciled against the current owner-scoped fork search")
    if not isinstance(expected_count, int) or len(records) != expected_count or registry.get("inventory_count") != expected_count:
        errors.append("active inventory count must match the reconciled live search result count")
    if len(set(names)) != len(names):
        errors.append("duplicate repository names found")
    if any(not isinstance(i, int) for i in ids) or len(set(ids)) != len(ids):
        errors.append("repository IDs must be unique integers")
    counts = {"public": 0, "private": 0}
    for record in records:
        name = record.get("repository")
        if not isinstance(name, str) or not name.startswith("TRTT-VOYAGE/"):
            errors.append(f"invalid owner-qualified repository identity: {name}")
        if record.get("is_fork") is not True:
            errors.append(f"repository must be identified as a fork: {name}")
        if record.get("visibility") not in counts:
            errors.append(f"invalid visibility: {name}")
        else:
            counts[record["visibility"]] += 1
        if record.get("runtime_enabled") is not False:
            errors.append(f"runtime must remain disabled: {name}")
        if record.get("integration_status") == "enrolled":
            errors.append(f"discovery must not silently enroll repository: {name}")
        if record.get("allowed_operations") != ["inspect", "dry_run"]:
            errors.append(f"unsafe or unexpected operations: {name}")
    if counts != reconciliation.get("visibility_counts"):
        errors.append(f"visibility counts mismatch: {counts}")
    historical = registry.get("historical_records", [])
    historical_names = [r.get("repository") for r in historical]
    if len(set(historical_names)) != len(historical_names):
        errors.append("duplicate historical repository names found")
    if set(names) & set(historical_names):
        errors.append("historical records must not overlap the active inventory")
    active_by_id = {r.get("repository_id"): r.get("repository") for r in records}
    for record in historical:
        status = record.get("reconciliation_status")
        if status == "renamed_alias":
            if active_by_id.get(record.get("repository_id")) != record.get("renamed_to"):
                errors.append(f"rename alias does not resolve by repository ID: {record.get('repository')}")
        elif status != "not_in_current_fork_search":
            errors.append(f"historical record lacks valid reconciliation status: {record.get('repository')}")
    engines = engine_map.get("engines", [])
    engine_ids = [e.get("id") for e in engines]
    if len(set(engine_ids)) != len(engine_ids):
        errors.append("duplicate engine IDs found")
    known = set(names)
    historical_by_name = {r.get("repository"): r for r in historical}
    for engine in engines:
        repository = engine.get("repository")
        if repository not in known:
            historical_record = historical_by_name.get(repository)
            blocked_unverified = (
                historical_record is not None
                and engine.get("status") == "blocked_unverified"
                and engine.get("repository_reference_status") == "not_found_or_inaccessible_2026-12-08"
                and historical_record.get("reconciliation_status") == "not_in_current_fork_search"
            )
            if not blocked_unverified:
                errors.append(f"engine references unknown repository: {engine.get('id')}")
        if engine.get("runtime_enabled") is not False:
            errors.append(f"engine runtime must remain disabled: {engine.get('id')}")
        if not engine.get("connection_mode") or not engine.get("role"):
            errors.append(f"engine contract incomplete: {engine.get('id')}")
    for edge in engine_map.get("relationships", []):
        if edge.get("from") not in engine_ids or edge.get("to") not in engine_ids:
            errors.append(f"relationship endpoint unknown: {edge}")
    if engine_map.get("policy", {}).get("live_publish_and_production_deploy_require_founder_approval") is not True:
        errors.append("Founder approval gate for live publishing/deployment must remain enabled")
    return errors
def main():
    registry = load(ROOT / "governance/registry/repositories.json")
    engine_map = load(ROOT / "governance/registry/engine-map.json")
    errors = validate(registry, engine_map)
    if errors:
        print(json.dumps({"decision": "REJECTED", "errors": errors}, indent=2))
        return 1
    print(json.dumps({
        "decision": "VALIDATED", "repositories": len(registry["repository_records"]),
        "historical_records": len(registry.get("historical_records", [])),
        "engines": len(engine_map["engines"]), "relationships": len(engine_map["relationships"]),
        "runtime_enabled": False,
    }, indent=2))
    return 0
if __name__ == "__main__":
    raise SystemExit(main())
