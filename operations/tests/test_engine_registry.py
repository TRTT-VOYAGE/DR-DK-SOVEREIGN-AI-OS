import json
import unittest
from pathlib import Path
from scripts.validate_engine_registry import validate
ROOT = Path(__file__).resolve().parents[2]
class EngineRegistryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.registry = json.loads((ROOT / "governance/registry/repositories.json").read_text(encoding="utf-8"))
        cls.engine_map = json.loads((ROOT / "governance/registry/engine-map.json").read_text(encoding="utf-8"))
    def test_committed_inventory_and_engine_map_validate(self):
        self.assertEqual(validate(self.registry, self.engine_map), [])
    def test_rejects_runtime_enabled_engine(self):
        altered = json.loads(json.dumps(self.engine_map)); altered["engines"][0]["runtime_enabled"] = True
        self.assertTrue(any("runtime must remain disabled" in x for x in validate(self.registry, altered)))
    def test_rejects_unknown_repository_reference(self):
        altered = json.loads(json.dumps(self.engine_map)); altered["engines"][0]["repository"] = "TRTT-VOYAGE/unknown"
        self.assertTrue(any("unknown repository" in x for x in validate(self.registry, altered)))
    def test_rejects_unsafe_operations(self):
        altered = json.loads(json.dumps(self.registry)); altered["repository_records"][0]["allowed_operations"] = ["delete"]
        self.assertTrue(any("unsafe or unexpected operations" in x for x in validate(altered, self.engine_map)))
    def test_rejects_missing_approval_gate(self):
        altered = json.loads(json.dumps(self.engine_map)); altered["policy"]["live_publish_and_production_deploy_require_founder_approval"] = False
        self.assertTrue(any("Founder approval gate" in x for x in validate(self.registry, altered)))
    def test_rejects_incomplete_inventory_count(self):
        altered = json.loads(json.dumps(self.registry)); altered["inventory_count"] -= 1
        self.assertTrue(any("active inventory count" in x for x in validate(altered, self.engine_map)))
    def test_rejects_silently_enrolled_repository(self):
        altered = json.loads(json.dumps(self.registry)); altered["repository_records"][0]["integration_status"] = "enrolled"
        self.assertTrue(any("discovery must not silently enroll" in x for x in validate(altered, self.engine_map)))
    def test_rejects_broken_rename_alias(self):
        altered = json.loads(json.dumps(self.registry))
        alias = next(r for r in altered["historical_records"] if r.get("reconciliation_status") == "renamed_alias")
        alias["renamed_to"] = "TRTT-VOYAGE/wrong-name"
        self.assertTrue(any("rename alias does not resolve" in x for x in validate(altered, self.engine_map)))
if __name__ == "__main__":
    unittest.main()
