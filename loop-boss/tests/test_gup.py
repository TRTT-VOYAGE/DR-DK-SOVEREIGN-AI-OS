import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "gup" / "validation"))
from validate_gup import load, validate

class GUPStructureTests(unittest.TestCase):
    def test_contract_role_and_dependencies(self):
        c = load("contract.json")
        self.assertEqual(c["id"], "gup")
        self.assertEqual(c["dependencies"], ["registry", "spider-web", "governance"])
        self.assertEqual(c["responsibility_bridge"]["runtime"], "NOT_IMPLEMENTED")

    def test_one_repository_plan_schema(self):
        s = load("schemas/gup-task-plan.schema.json")
        self.assertIn("canonical_repository", s["required"])
        self.assertIn("base_sha", s["required"])
        self.assertFalse(s["additionalProperties"])

    def test_loop_boss_acceptance_is_mandatory(self):
        c = load("lifecycle/state-machine.json")
        self.assertTrue(any(x["from"] == "LOOP_BOSS_ACCEPTANCE" and x["to"] == "TRTT_LOOP_HANDOFF" for x in c["transitions"]))
        self.assertFalse(any(x["from"] == "PLAN_DESIGN" and x["to"] == "TRTT_LOOP_HANDOFF" for x in c["transitions"]))

    def test_policy_forbids_authority_escalation(self):
        p = load("policies/gup-policy.json")
        self.assertIn("assistant_merge", p["forbidden"])
        self.assertIn("automatic_permission_renewal", p["forbidden"])
        self.assertIn("silent_fanout", p["forbidden"])

    def test_example_is_synthetic(self):
        e = load("examples/task-plan.example.json")
        self.assertTrue(e["task_id"].startswith("SYNTHETIC-"))
        self.assertEqual(e["plan_status"], "PROPOSED")

    def test_full_validator(self):
        self.assertEqual(validate(), [])

if __name__ == "__main__":
    unittest.main()
