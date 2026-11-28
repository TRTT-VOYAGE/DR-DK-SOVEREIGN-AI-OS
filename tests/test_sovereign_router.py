import json
import unittest
from pathlib import Path
from scripts.sovereign_router import RouterError, route

REGISTRY = json.loads(Path("registry/repositories.json").read_text(encoding="utf-8"))
KNOWN = REGISTRY["repository_records"][0]["repository"]

class SovereignRouterTests(unittest.TestCase):
    def test_known_repository_dry_run_is_policy_only(self):
        result = route(REGISTRY, KNOWN, "dry_run")
        self.assertEqual(result["decision"], "DRY_RUN_ONLY")
        self.assertFalse(result["target_access_performed"])
        self.assertFalse(result["repository_write_performed"])
        self.assertFalse(result["secrets_accessed"])

    def test_inspect_is_not_remote_inspection(self):
        result = route(REGISTRY, KNOWN, "inspect")
        self.assertFalse(result["target_access_performed"])
        self.assertEqual(result["repository_runtime"], "DISABLED")

    def test_unknown_repository_is_rejected(self):
        with self.assertRaises(RouterError):
            route(REGISTRY, "TRTT-VOYAGE/not-in-registry", "dry_run")

    def test_unsupported_task_is_rejected(self):
        with self.assertRaises(RouterError):
            route(REGISTRY, KNOWN, "deploy")

    def test_missing_safety_gate_is_rejected(self):
        altered = dict(REGISTRY)
        altered["global_safety"] = dict(REGISTRY["global_safety"])
        altered["global_safety"]["force_push_enabled"] = None
        with self.assertRaises(RouterError):
            route(altered, KNOWN, "dry_run")

    def test_disallowed_operation_is_rejected(self):
        altered = json.loads(json.dumps(REGISTRY))
        altered["repository_records"][0]["allowed_operations"] = []
        with self.assertRaises(RouterError):
            route(altered, KNOWN, "dry_run")

if __name__ == "__main__":
    unittest.main()
