import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ARCH = ROOT / "architecture"

def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))

class BlueprintReadinessTests(unittest.TestCase):
    def test_exact_six_hubs_and_discovery_hold(self):
        data = read_json(ARCH / "six-hub-system-map.json")
        self.assertEqual(data["hub_count"], 6)
        self.assertEqual({h["id"] for h in data["hubs"]},
                         {"factory", "governance", "crm", "discovery", "publishing", "presentation"})
        discovery = next(h for h in data["hubs"] if h["id"] == "discovery")
        self.assertIsNone(discovery["repository"])
        self.assertEqual(discovery["status"], "HOLD_IDENTITY_RECONCILIATION")
        self.assertEqual(set(discovery["repository_candidates"]), {
            "TRTT-VOYAGE/GitHub-SEO-Spider-Web-",
            "TRTT-VOYAGE/TRTT-VOYAGE-DISCOVERY-HUB",
        })

    def test_all_hub_and_support_edges_are_documentation_only(self):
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

    def test_handoff_matrix_preserves_owner_gate_and_exclusions(self):
        data = read_json(ARCH / "dependency-handoff-matrix.json")
        self.assertEqual(data["status"], "DOCUMENTED_CONTRACT_ONLY")
        self.assertTrue(any(x["from"] == "discovery" and x["status"] == "OWNER_HOLD"
                            for x in data["handoffs"]))
        self.assertTrue(any("No excluded repository" in x for x in data["invariants"]))

    def test_manifest_interfaces_are_unique_and_owner_retains_merge(self):
        manifest = read_json(ROOT / "manifest.json")
        interfaces = manifest["modules"][9]["interfaces"]
        ids = [x["id"] for x in interfaces if isinstance(x, dict)]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertTrue(manifest["authority"]["owner_reviews_and_merges"])
        self.assertFalse(manifest["authority"]["assistant_merge"])

if __name__ == "__main__":
    unittest.main()
