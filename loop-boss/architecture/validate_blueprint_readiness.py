#!/usr/bin/env python3
"""Offline validation of the 15-slot LOOP BOSS master blueprint."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ARCH = ROOT / "architecture"

def load(name):
    return json.loads((ARCH / name).read_text(encoding="utf-8"))

def validate():
    errors = []
    topology = load("six-hub-system-map.json")
    registry = load("master-blueprint-registry.json")
    if topology.get("hub_count") != 6:
        errors.append("exactly six operating hubs are required")
    slots = registry.get("nodes", [])
    if len(slots) != 15 or [x.get("slot") for x in slots] != list(range(1, 16)):
        errors.append("registry must contain ordered slots 1 through 15")
    counts = registry.get("counts", {})
    required_counts = {"operating_hubs": 6, "supporting_engines": 5,
                        "supporting_domain_portfolio_repositories": 4, "total_slots": 15}
    if any(counts.get(key) != value for key, value in required_counts.items()):
        errors.append("15-slot category counts do not match")
    if counts.get("supplemental_related_candidates") != 21 or counts.get("public_nonfork_owner_repositories") != 104 or counts.get("registered_supplemental_supporting_repositories") != 2:
        errors.append("live public census and supplemental candidate counts must be recorded")
    discovery = next((x for x in slots if x.get("id") == "discovery"), {})
    if discovery.get("repository") != "TRTT-VOYAGE/TRTT-LOOP-BOSS-DISCOVERY":
        errors.append("canonical Discovery identity mismatch")
    portfolio = next((x for x in slots if x.get("id") == "portfolio-status"), {})
    if portfolio.get("repository") is not None or portfolio.get("identity_status") != "RESERVED_LOGICAL_MODULE_NO_REPOSITORY_ASSIGNED":
        errors.append("ALL-LIVE must remain a reserved logical module with no repository assigned")
    mother = registry.get("mother_pr", {})
    if mother.get("number") != 616 or mother.get("merge_target") is not False:
        errors.append("Mother PR #616 must remain non-mergeable by design")
    if mother.get("new_mother_prs") is not False or mother.get("implementation_route") != "OWNER_DIRECTED_CHILD_PR_ONLY_AFTER_BLUEPRINT_VERIFICATION":
        errors.append("future implementation must use Child PRs only")
    if any(edge.get("runtime") != "NOT_CONNECTED" for edge in topology.get("edges", [])):
        errors.append("hub topology must not claim live runtime connections")
    if topology.get("repository_topology", {}).get("total_slots") != 15:
        errors.append("machine topology must declare 15 slots")
    return errors

if __name__ == "__main__":
    problems = validate()
    if problems:
        print("MASTER BLUEPRINT: FAIL")
        for item in problems:
            print(f"- {item}")
        raise SystemExit(1)
    print("MASTER BLUEPRINT: PASS — 15 logical slots, six hubs, five engines, four domain/portfolio slots; runtime not claimed.")
