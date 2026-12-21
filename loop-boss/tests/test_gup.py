import json
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GUP = ROOT / "gup"

def read_json(path):
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)

class GUPStructureTests(unittest.TestCase):
    def test_contract_role_and_dependencies(self):
        c = read_json(GUP / "contract.json")
        self.assertEqual(c["id"], "gup")
        self.assertEqual(c["dependencies"], ["registry", "spider-web", "governance"])
        self.assertEqual(c["responsibility_bridge"]["runtime"], "NOT_IMPLEMENTED")

    def test_single_repository_plan_schema(self):
        s = read_json(GUP / "schemas" / "gup-task-plan.schema.json")
        self.assertIn("canonical_repository", s["required"])
        self.assertIn("base_sha", s["required"])
        self.assertIs(s["additionalProperties"], False)

    def test_loop_boss_acceptance_is_mandatory(self):
        c = read_json(GUP / "lifecycle" / "state-machine.json")
        self.assertTrue(any(x["from"] == "LOOP_BOSS_ACCEPTANCE" and x["to"] == "TRTT_LOOP_HANDOFF" for x in c["transitions"]))
        self.assertFalse(any(x["from"] == "PLAN_DESIGN" and x["to"] == "TRTT_LOOP_HANDOFF" for x in c["transitions"]))

    def test_policy_forbids_authority_escalation(self):
        p = read_json(GUP / "policies" / "gup-policy.json")
        self.assertIn("assistant_merge", p["forbidden"])
        self.assertIn("automatic_permission_renewal", p["forbidden"])
        self.assertIn("silent_fanout", p["forbidden"])

    def test_example_is_synthetic(self):
        e = read_json(GUP / "examples" / "task-plan.example.json")
        self.assertTrue(e["task_id"].startswith("SYNTHETIC-"))
        self.assertEqual(e["plan_status"], "PROPOSED")

    def test_offline_validator_executes(self):
        result = subprocess.run(
            [sys.executable, str(GUP / "validation" / "validate_gup.py")],
            cwd=ROOT.parent, capture_output=True, text=True, check=False
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

if __name__ == "__main__":
    unittest.main()
