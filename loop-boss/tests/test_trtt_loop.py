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

    def test_assistant_bridge_is_bounded_and_governed(self):
        bridge = load(ROOT / "../integrations/diamond-king-assistant-bridge.json")
        self.assertEqual(bridge["actors"]["assistant"]["id"], "DIAMOND KING ASSISTANT")
        self.assertEqual(bridge["actors"]["controller"]["id"], "LOOP BOSS")
        self.assertEqual(bridge["actors"]["executor"]["id"], "TRTT LOOP")
        self.assertFalse(bridge["trigger"]["starts_background_work"])
        self.assertFalse(bridge["trigger"]["grants_new_permissions"])
        self.assertFalse(bridge["safety"]["assistant_merge"])
        self.assertEqual(bridge["status"], "CONTRACT_ONLY_NOT_RUNTIME_CONNECTED")

    def test_continuity_adapter_maps_all_seven_phases(self):
        adapter = load(ROOT / "continuity/adapter-contract.json")
        self.assertEqual(set(adapter["phase_checkpoint_mapping"]), set(PHASES))
        self.assertEqual(adapter["continuity_engine"], "ONE CONTINUOUS WORK CYCLE")
        self.assertEqual(adapter["runtime"], "NOT_IMPLEMENTED")

    def test_state_machine_requires_fresh_task_acceptance(self):
        machine = load(ROOT / "architecture/execution-state-machine.json")
        self.assertTrue(any(x["from"] == "NEXT_TASK_READY" and x["to"] == "CONNECT" for x in machine["transitions"]))
        self.assertIn("No previous authorization is automatically renewed.", machine["invariants"])

    def test_full_validator(self):
        self.assertEqual(validate(), [])

if __name__ == "__main__":
    unittest.main()
