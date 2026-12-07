#!/usr/bin/env python3
"""Validate the DR-DK repository inventory and engine integration map."""
from __future__ import annotations
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
def load(path):
    return json.loads(path.read_text(encoding="utf-8"))
def validate(registry, engine_map):
    errors = []
    records = registry.get("repository_records")
    if not isinstance(records, list): return ["repository_records must be an array"]
    names = [r.get("repository") for r in records]
    ids = [r.get("repository_id") for r in records]
    if len(records) != 192 or registry.get("inventory_count") != 192: errors.append("inventory must contain exactly 192 reconciled records")
    if len(set(names)) != len(names): errors.append("duplicate repository names found")
    if any(not isinstance(i, int) for i in ids) or len(set(ids)) != len(ids): errors.append("repository IDs must be unique integers")
    counts = {"public": 0, "private": 0}
    for record in records:
        if record.get("visibility") not in counts: errors.append(f"invalid visibility: {record.get('repository')}")
        else: counts[record["visibility"]] += 1
        if record.get("runtime_enabled") is not False: errors.append(f"runtime must remain disabled: {record.get('repository')}")
        if record.get("allowed_operations") != ["inspect", "dry_run"]: errors.append(f"unsafe or unexpected operations: {record.get('repository')}")
    if counts != {"public": 191, "private": 1}: errors.append(f"visibility counts mismatch: {counts}")
    private = [r for r in records if r.get("visibility") == "private"]
    if len(private) != 1 or private[0].get("repository") != "TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT": errors.append("expected private vault identity is not verified")
    engines = engine_map.get("engines", [])
    engine_ids = [e.get("id") for e in engines]
    if len(set(engine_ids)) != len(engine_ids): errors.append("duplicate engine IDs found")
    known = set(names)
    for engine in engines:
        if engine.get("repository") not in known: errors.append(f"engine references unknown repository: {engine.get('id')}")
        if engine.get("runtime_enabled") is not False: errors.append(f"engine runtime must remain disabled: {engine.get('id')}")
        if not engine.get("connection_mode") or not engine.get("role"): errors.append(f"engine contract incomplete: {engine.get('id')}")
    for edge in engine_map.get("relationships", []):
        if edge.get("from") not in engine_ids or edge.get("to") not in engine_ids: errors.append(f"relationship endpoint unknown: {edge}")
    if engine_map.get("policy", {}).get("live_publish_and_production_deploy_require_founder_approval") is not True: errors.append("Founder approval gate for live publishing/deployment must remain enabled")
    return errors
def main():
    registry = load(ROOT / "registry/repositories.json")
    engine_map = load(ROOT / "registry/engine-map.json")
    errors = validate(registry, engine_map)
    if errors:
        print(json.dumps({"decision":"REJECTED","errors":errors}, indent=2)); return 1
    print(json.dumps({"decision":"VALIDATED","repositories":len(registry["repository_records"]),"engines":len(engine_map["engines"]),"relationships":len(engine_map["relationships"]),"runtime_enabled":False}, indent=2)); return 0
if __name__ == "__main__":
    raise SystemExit(main())
