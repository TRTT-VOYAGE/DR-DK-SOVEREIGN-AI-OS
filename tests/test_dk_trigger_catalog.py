import re
import unittest
from pathlib import Path
from scripts.dk_trigger_catalog import TASKS, TRIGGER_NAMES, build_receipt, trigger_id

class TriggerCatalogTests(unittest.TestCase):
    def test_exactly_100_canonical_owner_trigger_ids(self):
        self.assertEqual(len(TRIGGER_NAMES), 100)
        self.assertEqual(len(TASKS), 100)
        self.assertEqual(len(set(TASKS)), 100)
        self.assertEqual(list(TASKS)[0], "DK-TRIGGER-001-MASTER-WAKE")
        self.assertEqual(list(TASKS)[-1], "DK-TRIGGER-100-ROADMAP-OPTIMIZER")

    def test_every_trigger_has_input_output_permission_and_test_contract(self):
        for key, spec in TASKS.items():
            with self.subTest(trigger=key):
                self.assertEqual(key, trigger_id(spec["trigger_number"]))
                self.assertEqual(spec["task_name"], key.split("-", 3)[-1])
                self.assertTrue(spec["input"])
                self.assertTrue(spec["output"])
                self.assertEqual(spec["permission"], "contents:read")
                self.assertTrue(spec["test"])
                self.assertEqual(spec["execution_mode"], "read-only-contract")

    def test_workflow_exposes_exact_canonical_trigger_ids(self):
        workflow = Path(__file__).resolve().parents[1] / ".github" / "workflows" / "dk-100-trigger-control-panel.yml"
        content = workflow.read_text(encoding="utf-8")
        options = re.findall(r"^\s+- (DK-TRIGGER-\d{3}-[A-Z0-9-]+)$", content, re.MULTILINE)
        self.assertEqual(options, list(TASKS))

    def test_all_100_routes_generate_auditable_not_executed_receipts(self):
        for key, spec in TASKS.items():
            with self.subTest(trigger=key):
                receipt = build_receipt(key, "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS", "TRTT-VOYAGE", "12345")
                self.assertEqual(receipt["trigger_id"], key)
                self.assertEqual(receipt["task_name"], spec["task_name"])
                self.assertEqual(receipt["result"], "ROUTED_NOT_EXECUTED")
                self.assertEqual(receipt["permission"], "contents:read")
                self.assertIn("NOT EXECUTED", receipt["boundary"])

    def test_invalid_trigger_and_inputs_are_rejected(self):
        for args in [
            ("DK-TRIGGER-101-NOT-REAL", "owner/repo", "owner", "1"),
            ("DK-TRIGGER-001-MASTER-WAKE", "invalid", "owner", "1"),
            ("DK-TRIGGER-001-MASTER-WAKE", "owner/repo", "", "1"),
            ("DK-TRIGGER-001-MASTER-WAKE", "owner/repo", "owner", ""),
        ]:
            with self.subTest(args=args):
                with self.assertRaises(ValueError):
                    build_receipt(*args)

if __name__ == "__main__":
    unittest.main()
