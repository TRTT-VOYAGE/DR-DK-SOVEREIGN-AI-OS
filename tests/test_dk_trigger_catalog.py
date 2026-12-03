import re
import unittest
from pathlib import Path
from scripts.dk_trigger_catalog import TASKS, build_receipt

class TriggerCatalogTests(unittest.TestCase):
    def test_exactly_100_unique_trigger_ids(self):
        self.assertEqual(len(TASKS), 100)
        self.assertEqual(len(set(TASKS)), 100)
        self.assertEqual(list(TASKS)[0], 'TRIGGER-001')
        self.assertEqual(list(TASKS)[-1], 'TRIGGER-100')

    def test_workflow_exposes_the_same_100_trigger_options(self):
        workflow = Path(__file__).resolve().parents[1] / ".github" / "workflows" / "dk-100-trigger-control-panel.yml"
        content = workflow.read_text(encoding="utf-8")
        options = re.findall(r"^\\s+- (TRIGGER-\\d{3})$", content, re.MULTILINE)
        self.assertEqual(options, list(TASKS))

    def test_every_trigger_routes_to_a_distinct_task(self):
        self.assertEqual(len(set(TASKS.values())), 100)
        for trigger_id, task in TASKS.items():
            with self.subTest(trigger=trigger_id):
                receipt = build_receipt(trigger_id, 'TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS', 'owner', '123')
                self.assertEqual(receipt['trigger_id'], trigger_id)
                self.assertEqual(receipt['task'], task)
                self.assertEqual(receipt['result'], 'ROUTED')
                self.assertIn('does not execute', receipt['execution_boundary'])

    def test_unknown_trigger_is_rejected(self):
        with self.assertRaises(ValueError):
            build_receipt('TRIGGER-101', 'owner/repo', 'owner', '123')

    def test_invalid_repository_or_requester_is_rejected(self):
        with self.assertRaises(ValueError):
            build_receipt('TRIGGER-001', 'invalid', 'owner', '123')
        with self.assertRaises(ValueError):
            build_receipt('TRIGGER-001', 'owner/repo', '', '123')

if __name__ == '__main__':
    unittest.main()