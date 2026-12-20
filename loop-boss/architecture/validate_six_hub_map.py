#!/usr/bin/env python3
"""Offline validator for the six operating hubs and five supporting repositories."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
MAP = ROOT / "architecture" / "six-hub-system-map.json"
EXPECTED_HUBS = {"factory", "governance", "crm", "discovery", "publishing", "presentation"}
EXPECTED_SUPPORT = {
    "spider-agent-engine", "spider-graph-engine", "spider-github-insights",
    "spider-web-framework", "spider-project-directory",
}
EXPECTED_BUILD_ORDER = [
    "spider-agent-engine", "spider-graph-engine", "spider-github-insights",
    "spider-web-framework", "spider-project-directory",
]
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
    if len(hubs) != 6 or set(ids) != EXPECTED_HUBS or len(ids) != len(set(ids)):
        errors.append("exactly six unique canonical operating-hub roles are required")
    if any(hub.get("repository") in EXCLUDED for hub in hubs):
        errors.append("permanently excluded repository appears in the hub map")
    known_hubs = set(ids)
    for edge in data.get("edges", []):
        if edge.get("from") not in known_hubs or edge.get("to") not in known_hubs:
            errors.append("hub edge references an unknown hub")
        if edge.get("runtime") != "NOT_CONNECTED":
            errors.append("documented hub edge must not claim runtime connectivity")
    layer = data.get("supporting_repository_layer", {})
    support = layer.get("repositories", [])
    support_ids = [item.get("id") for item in support]
    if layer.get("count") != 5 or set(support_ids) != EXPECTED_SUPPORT or len(support_ids) != len(set(support_ids)):
        errors.append("five unique verified supporting-repository references are required")
    if any(item.get("repository") in EXCLUDED for item in support):
        errors.append("permanently excluded repository appears in supporting layer")
    known_nodes = known_hubs | set(support_ids)
    for edge in layer.get("handoffs", []):
        if edge.get("from") not in known_nodes or edge.get("to") not in known_nodes:
            errors.append("support hand-off references an unknown node")
        if edge.get("runtime") != "NOT_CONNECTED":
            errors.append("support hand-off must not claim runtime connectivity")
    if layer.get("status") != "CANDIDATE_REFERENCE_ONLY":
        errors.append("support layer must remain candidate-reference-only")
    if data.get("status") != "DOCUMENTED_ROUTE_ONLY":
        errors.append("topology must remain documentation-only")
    readiness = data.get("readiness", {})
    if readiness.get("cross_hub_transport") != "NOT_IMPLEMENTED":
        errors.append("cross-hub transport must remain NOT_IMPLEMENTED")
    if readiness.get("supporting_repository_runtime") != "NOT_IMPLEMENTED":
        errors.append("supporting runtime must remain NOT_IMPLEMENTED")
    discovery = next((hub for hub in hubs if hub.get("id") == "discovery"), {})
    if discovery.get("status") != "DOCUMENTED_CANONICAL_IDENTITY" or discovery.get("repository") != "TRTT-VOYAGE/TRTT-LOOP-BOSS-DISCOVERY":
        errors.append("canonical Discovery identity must match the verified public repository")
    topology = data.get("repository_topology", {})
    if topology.get("total_slots") != 15 or topology.get("operating_hub_slots") != 6 or topology.get("supporting_engine_slots") != 5 or topology.get("supporting_repository_slots") != 4:
        errors.append("repository topology must contain six hubs, five engines and four domain/portfolio slots")
    if topology.get("named_resolved_endpoints") != 14 or topology.get("discovery_identity") != "RESOLVED_TO_TRTT_LOOP_BOSS_DISCOVERY" or topology.get("portfolio_identity") != "RESERVED_LOGICAL_MODULE_NO_REPOSITORY_ASSIGNED":
        errors.append("topology must record resolved Discovery identity and the separate ALL-LIVE limitation")
    portfolio = layer.get("portfolio_and_domain_repositories", {})
    if portfolio.get("count") != 4 or len(portfolio.get("repositories", [])) != 4:
        errors.append("four supporting domain/portfolio slots are required")
    all_live = next((x for x in portfolio.get("repositories", []) if x.get("id") == "portfolio-status"), {})
    if all_live.get("identity_status") != "RESERVED_LOGICAL_MODULE_NO_REPOSITORY_ASSIGNED":
        errors.append("ALL-LIVE must remain a reserved logical module with no repository assigned")
    build_order = layer.get("build_order", [])
    order_ids = [item.get("id") for item in build_order]
    if order_ids != EXPECTED_BUILD_ORDER or [item.get("priority") for item in build_order] != [1, 2, 3, 4, 5]:
        errors.append("supporting repository build order or priorities are incorrect")
    factory_handoffs = [edge for edge in layer.get("handoffs", []) if edge.get("to") == "factory"]
    if {edge.get("from") for edge in factory_handoffs} != EXPECTED_SUPPORT or len(factory_handoffs) != 5:
        errors.append("each of the five supporting repositories must have one documented hand-off to LOOP BOSS")
    if any(edge.get("runtime") != "NOT_CONNECTED" or edge.get("status") != "PROPOSED_INTERFACE_ONLY" for edge in factory_handoffs):
        errors.append("supporting repository interfaces must remain proposed and runtime-disconnected")
    if any(item.get("build_priority") != i for i, item in enumerate(support, start=1)):
        errors.append("supporting repository entries must expose their build priority")
    return errors
if __name__ == "__main__":
    problems = validate()
    if problems:
        print("15-SLOT LOOP TOPOLOGY: FAIL")
        for problem in problems: print(f"- {problem}")
        raise SystemExit(1)
    print("15-SLOT LOOP TOPOLOGY: PASS — six hubs, five supporting engines, four domain/portfolio slots; runtime remains disconnected.")
