import sys
import unittest
from pathlib import Path

LOOP = Path(__file__).resolve().parents[1] / "loop"
sys.path.insert(0, str(LOOP / "validation"))
from validate_trtt_loop import PHASES, ROOT, load, validate

class TRTTLoopStructureTests(unittest.TestCase):
    def test_exact_seven_phase_order(self):
        files = sorted((ROOT / "phases").glob("[0-9][0-9]-*.json"))
        self.assertEqual([load(p)["id"] for p in files], PHASES)

    def test_all_phase_contracts_have_gates_and_stops(self):
        for path in sorted((ROOT / "phases").glob("[0-9][0-9]-*.json")):
            with self.subTest(phase=path.name):
                phase = load(path)
                self.assertTrue(phase["inputs"])
                self.assertTrue(phase["outputs"])
                self.assertTrue(phase["success_gate"])
                self.assertTrue(phase["stop_conditions"])

    def test_task_envelope_requires_authorization_and_scope(self):
        required = set(load(ROOT / "schemas/task-envelope.schema.json")["required"])
        self.assertTrue({"task_id", "idempotency_key", "authorization_ref", "repository", "allowed_paths"}.issubset(required))

    def test_retry_is_bounded_and_idempotent(self):
        policy = load(ROOT / "policies/retry-policy.json")
        self.assertLessEqual(policy["max_attempts_per_phase"], 3)
        self.assertTrue(policy["idempotency_required"])

    def test_privileged_actions_are_forbidden(self):
        forbidden = set(load(ROOT / "adapters/adapter-contract.json")["forbidden_capabilities"])
        self.assertTrue({"merge", "self_approval", "force_push", "branch_delete", "default_branch_write", "deployment"}.issubset(forbidden))

    def test_full_validator(self):
        self.assertEqual(validate(), [])

if __name__ == "__main__":
    unittest.main()
