import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


class T32WorkflowContracts(unittest.TestCase):
    def test_execution_worker_paths_have_real_newlines(self):
        source = (ROOT / ".github/workflows/dk-os-ai-execution-worker.yml").read_text(encoding="utf-8")
        self.assertNotIn("\\n      -", source)
        self.assertIn('tests/test_t32_workflow_contracts.py', source)

    def test_control_plane_workflow_uses_indented_block_scalar(self):
        source = (ROOT / ".github/workflows/drdk-control-plane-validation.yml").read_text(encoding="utf-8")
        self.assertIn("run: |", source)
        self.assertNotIn("run: python - <<'PY'", source)
        self.assertIn('registry/t32-control-plane-pilot.json', source)
        self.assertIn('PYTHONPATH=. python scripts/control_plane_cli.py', source)
        self.assertIn('python -m unittest discover -s tests', source)

    def test_pilot_registry_is_fail_closed(self):
        registry = json.loads((ROOT / "governance/registry/t32-control-plane-pilot.json").read_text(encoding="utf-8"))
        self.assertIs(registry["runtime_enabled"], False)
        for value in registry["global_safety"].values():
            self.assertIs(value, False)
        self.assertEqual(len(registry["repository_records"]), 1)
        record = registry["repository_records"][0]
        self.assertEqual(record["allowed_operations"], ["inspect", "dry_run"])
        self.assertIs(record["runtime_enabled"], False)

    def test_control_plane_example_avoids_protected_base_branch(self):
        envelope = json.loads((ROOT / "resources/examples/control-plane-dry-run.json").read_text(encoding="utf-8"))
        self.assertTrue(envelope["base_branch"].startswith("feature/"))
        self.assertEqual(envelope["task_type"], "dry_run")
        self.assertEqual(envelope["approval_level"], "read_only")

    def test_fork_map_has_all_226_discovery_rows_without_false_claims(self):
        mapping = json.loads((ROOT / "governance/inventory/t32-fork-parent-license-map-2026-12-05.json").read_text(encoding="utf-8"))
        rows = mapping["repositories"]
        self.assertEqual(len(rows), 226)
        self.assertEqual(len({row["repository"] for row in rows}), 226)
        self.assertTrue(all(row["metadata_status"] in {"FETCHED", "FETCH_FAILED", "PARENT_AND_LICENSE_METADATA_NOT_FETCHED"} for row in rows))
        pending = sum(row["metadata_status"] != "FETCHED" for row in rows)
        self.assertEqual(mapping["counts"]["metadata_pending"], pending)
        self.assertEqual(mapping["counts"]["metadata_fetched"], 226 - pending)


if __name__ == "__main__":
    unittest.main()
