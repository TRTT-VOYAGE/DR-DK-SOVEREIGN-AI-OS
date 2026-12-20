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
    if counts != {"operating_hubs": 6, "supporting_engines": 5,
                  "supporting_domain_portfolio_repositories": 4, "total_slots": 15}:
        errors.append("15-slot category counts do not match")
    discovery = next((x for x in slots if x.get("id") == "discovery"), {})
    if discovery.get("repository") != "TRTT-VOYAGE/GitHub-SEO-Spider-Web-":
        errors.append("canonical Discovery identity mismatch")
    portfolio = next((x for x in slots if x.get("id") == "portfolio-status"), {})
    if portfolio.get("repository") is not None or portfolio.get("identity_status") != "NOT_FOUND_IN_ORG_SEARCH":
        errors.append("ALL-LIVE must remain an unresolved candidate, not an invented endpoint")
    mother = registry.get("mother_pr", {})
    if mother.get("number") != 616 or mother.get("merge_target") is not False:
        errors.append("Mother PR #616 must remain non-mergeable by design")
    if mother.get("new_mother_prs") is not False or mother.get("implementation_route") != "CHILD_PRS_ONLY":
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
