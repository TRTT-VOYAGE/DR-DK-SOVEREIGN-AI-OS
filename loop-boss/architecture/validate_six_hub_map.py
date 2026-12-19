#!/usr/bin/env python3
"""Offline validator for the six operating-hub topology; no network or writes."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
MAP = ROOT / "architecture" / "six-hub-system-map.json"
EXPECTED = {"factory", "governance", "crm", "discovery", "publishing", "presentation"}
EXCLUDED = {
    "TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING-PRIVATE-VAULT",
    "TRTT-VOYAGE/DR-DK-IDEAS-GODOWN",
    "TRTT-VOYAGE/DK-IDEAS-GODOWN",
}
def validate():
    errors = []
    data = json.loads(MAP.read_text(encoding="utf-8"))
    hubs = data.get("hubs", [])
    ids = [hub.get("id") for hub in hubs]
    if len(hubs) != 6 or set(ids) != EXPECTED or len(ids) != len(set(ids)):
        errors.append("exactly six unique canonical operating hubs are required")
    if any(hub.get("repository") in EXCLUDED for hub in hubs):
        errors.append("permanently excluded repository appears in the hub map")
    known = set(ids)
    for edge in data.get("edges", []):
        if edge.get("from") not in known or edge.get("to") not in known:
            errors.append("edge references an unknown hub")
        if edge.get("runtime") != "NOT_CONNECTED":
            errors.append("documented edge must not claim runtime connectivity")
    discovery = next((hub for hub in hubs if hub.get("id") == "discovery"), {})
    if discovery.get("status") != "HOLD_IDENTITY_RECONCILIATION":
        errors.append("Discovery identity conflict must remain on HOLD")
    readiness = data.get("readiness", {})
    if readiness.get("cross_hub_transport") != "NOT_IMPLEMENTED":
        errors.append("cross-hub transport must remain NOT_IMPLEMENTED")
    if data.get("status") != "DOCUMENTED_ROUTE_ONLY":
        errors.append("topology must remain documentation-only")
    return errors
if __name__ == "__main__":
    problems = validate()
    if problems:
        print("SIX-HUB MAP: FAIL")
        for problem in problems: print(f"- {problem}")
        raise SystemExit(1)
    print("SIX-HUB MAP: PASS — six hubs, valid edges, exclusions and runtime boundaries.")
