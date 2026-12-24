#!/usr/bin/env python3
"""Offline graph validator for the Bridge/Stair/Spider Web/Loop topology."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
CONTRACT = ROOT / "resilience" / "four-pillar-resilience.json"
EXPECTED = {"BRIDGE", "STAIR", "SPIDER_WEB", "LOOP"}

def connected(nodes, edges):
    if not nodes:
        return True
    seen = {next(iter(nodes))}
    changed = True
    while changed:
        changed = False
        for a, b in edges:
            if a in seen and b in nodes and b not in seen:
                seen.add(b); changed = True
            if b in seen and a in nodes and a not in seen:
                seen.add(a); changed = True
    return seen == nodes

def validate(data):
    errors = []
    if not isinstance(data, dict):
        return ["contract must be an object"]
    nodes = data.get("nodes")
    if not isinstance(nodes, list):
        return ["nodes must be an array"]
    ids = [n.get("id") for n in nodes if isinstance(n, dict)]
    if set(ids) != EXPECTED or len(ids) != 4:
        errors.append("exactly BRIDGE, STAIR, SPIDER_WEB and LOOP nodes are required")
    links = data.get("links")
    if not isinstance(links, list):
        return errors + ["links must be an array"]
    pairs = []
    edge_ids = []
    for link in links:
        if not isinstance(link, dict):
            errors.append("every link must be an object"); continue
        a, b = link.get("from"), link.get("to")
        if a not in EXPECTED or b not in EXPECTED or a == b:
            errors.append("link endpoints must be two distinct known pillars"); continue
        if link.get("bidirectional") is not True:
            errors.append(f"{a}--{b}: link must be bidirectional")
        pair = tuple(sorted((a, b)))
        pairs.append(pair); edge_ids.append(link.get("id"))
        if not isinstance(link.get("purpose"), str) or not link["purpose"].strip():
            errors.append(f"{a}--{b}: purpose is required")
    if len(pairs) != 6 or len(set(pairs)) != 6:
        errors.append("K4 requires exactly six unique pairwise links")
    if len(edge_ids) != len(set(edge_ids)):
        errors.append("link IDs must be unique")
    if set(pairs) != {tuple(sorted((a,b))) for a in EXPECTED for b in EXPECTED if a < b}:
        errors.append("every pair of pillars must have a direct link")
    if not connected(EXPECTED, pairs):
        errors.append("baseline topology is disconnected")
    for failed in pairs:
        remaining = [edge for edge in pairs if edge != failed]
        if not connected(EXPECTED, remaining):
            errors.append(f"single-link failure disconnects graph: {failed}")
    for failed_node in EXPECTED:
        remaining_nodes = EXPECTED - {failed_node}
        remaining_edges = [edge for edge in pairs if failed_node not in edge]
        if not connected(remaining_nodes, remaining_edges):
            errors.append(f"single-pillar failure disconnects remaining graph: {failed_node}")
    failure = data.get("failure_model", {})
    if failure.get("tolerated_single_edge_failures") is not True:
        errors.append("single-edge tolerance must be declared")
    if failure.get("tolerated_single_pillar_unavailability") is not True:
        errors.append("single-pillar tolerance must be declared")
    if failure.get("automatic_failover") is not False:
        errors.append("automatic failover must remain disabled")
    if data.get("runtime") != "NOT_IMPLEMENTED":
        errors.append("runtime must remain NOT_IMPLEMENTED")
    authority = data.get("authority", {})
    for key in ("automatic_merge", "automatic_authorization_renewal"):
        if authority.get(key) is not False:
            errors.append(f"{key} must remain false")
    return errors

def main():
    data = json.loads(CONTRACT.read_text(encoding="utf-8"))
    errors = validate(data)
    if errors:
        print("FOUR-PILLAR RESILIENCE: FAIL")
        print("\n".join("- " + error for error in errors))
        raise SystemExit(1)
    print("FOUR-PILLAR RESILIENCE: PASS")
    print("K4 topology remains connected after any one link or pillar is removed.")
    print("Runtime and automatic failover remain NOT IMPLEMENTED / disabled.")

if __name__ == "__main__":
    main()
