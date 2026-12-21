import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ARCH = ROOT / "architecture"

def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))

class BlueprintReadinessTests(unittest.TestCase):
    def test_exact_six_hubs_and_canonical_discovery(self):
        data = read_json(ARCH / "six-hub-system-map.json")
        self.assertEqual(data["hub_count"], 6)
        self.assertEqual({h["id"] for h in data["hubs"]},
                         {"factory", "governance", "crm", "discovery", "publishing", "presentation"})
        discovery = next(h for h in data["hubs"] if h["id"] == "discovery")
        self.assertEqual(discovery["repository"], "TRTT-VOYAGE/TRTT-LOOP-BOSS-DISCOVERY")
        self.assertEqual(discovery["status"], "DOCUMENTED_CANONICAL_IDENTITY")

    def test_fifteen_slot_inventory_is_complete(self):
        data = read_json(ARCH / "six-hub-system-map.json")
        topology = data["repository_topology"]
        self.assertEqual(topology["total_slots"], 15)
        self.assertEqual(topology["operating_hub_slots"], 6)
        self.assertEqual(topology["supporting_engine_slots"], 5)
        self.assertEqual(topology["supporting_repository_slots"], 4)
        portfolio = data["supporting_repository_layer"]["portfolio_and_domain_repositories"]
        self.assertEqual(len(portfolio["repositories"]), 4)
        all_live = next(x for x in portfolio["repositories"] if x["id"] == "portfolio-status")
        self.assertEqual(all_live["identity_status"], "RESERVED_LOGICAL_MODULE_NO_REPOSITORY_ASSIGNED")

    def test_live_census_and_related_candidates_are_recorded(self):
        registry = read_json(ARCH / "master-blueprint-registry.json")
        self.assertEqual(registry["counts"]["public_nonfork_owner_repositories"], 104)
        self.assertEqual(registry["counts"]["supplemental_related_candidates"], 21)
        self.assertEqual(len(registry["supplemental_related_candidates"]), 21)
        portfolio = next(node for node in registry["nodes"] if node["id"] == "portfolio-status")
        self.assertIsNone(portfolio["repository"])
        self.assertEqual(portfolio["identity_status"], "RESERVED_LOGICAL_MODULE_NO_REPOSITORY_ASSIGNED")
        self.assertEqual(registry["public_inventory_snapshot"]["page_1_records"], 100)
        self.assertEqual(registry["public_inventory_snapshot"]["page_2_records"], 4)
        self.assertEqual(registry["counts"]["registered_supplemental_supporting_repositories"], 2)

    def test_all_edges_are_documentation_only(self):
        data = read_json(ARCH / "six-hub-system-map.json")
        self.assertTrue(all(e["runtime"] == "NOT_CONNECTED" for e in data["edges"]))
        support = data["supporting_repository_layer"]
        self.assertEqual(support["count"], 5)
        self.assertTrue(all(e["runtime"] == "NOT_CONNECTED" for e in support["handoffs"]))

    def test_support_assessment_keeps_license_and_runtime_gates_open(self):
        data = read_json(ARCH / "supporting-repository-assessment.json")
        self.assertEqual(len(data["repositories"]), 5)
        for item in data["repositories"].values():
            self.assertEqual(item["license_status"], "NOT_DECLARED_OR_VERIFIED")
            self.assertIn("NOT_CONNECTED", item["routing_status"])

    def test_handoff_matrix_preserves_authorization_gate(self):
        data = read_json(ARCH / "dependency-handoff-matrix.json")
        self.assertEqual(data["status"], "DOCUMENTED_CONTRACT_ONLY")
        self.assertTrue(any(x["from"] == "discovery" and x["status"] == "REFERENCE_ONLY"
                            for x in data["handoffs"]))
        self.assertTrue(any("No excluded repository" in x for x in data["invariants"]))

    def test_mother_pr_lifecycle_and_child_pr_only(self):
        registry = read_json(ARCH / "master-blueprint-registry.json")
        self.assertEqual(registry["mother_pr"]["number"], 616)
        self.assertFalse(registry["mother_pr"]["merge_target"])
        self.assertFalse(registry["mother_pr"]["new_mother_prs"])
        self.assertEqual(registry["mother_pr"]["implementation_route"], "OWNER_DIRECTED_CHILD_PR_ONLY_AFTER_BLUEPRINT_VERIFICATION")

if __name__ == "__main__":
    unittest.main()
