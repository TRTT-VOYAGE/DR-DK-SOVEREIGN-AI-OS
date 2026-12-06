import copy
import unittest

from plan_generator import generate_plan
from bounded_agent_executor import simulate_plan


def request(**overrides):
    value = {
        "task_id": "TASK-47-001",
        "objective": "Prepare a bounded, read-only simulation.",
        "target": {"repository": "TRTT-VOYAGE/EXAMPLE-REPO", "base_ref": "main"},
        "scope": {
            "allowed_paths": ["docs/status.md"],
            "excluded_actions": ["delete", "merge"],
            "constraints": ["No external side effects."],
        },
        "risk_tier": "low",
    }
    value.update(overrides)
    return value


class BoundedAgentExecutorTests(unittest.TestCase):
    def setUp(self):
        self.request = request()
        self.plan = generate_plan(self.request)

    def test_valid_plan_produces_simulation_only_trace(self):
        result = simulate_plan(self.plan, self.request)
        self.assertEqual(result["status"], "simulation_complete")
        self.assertTrue(result["validation_passed"])
        self.assertEqual(result["step_count"], len(self.plan["steps"]))
        self.assertTrue(all(step["state"] == "simulated" for step in result["simulated_steps"]))
        self.assertFalse(result["side_effects_performed"])
        self.assertEqual(result["tool_calls_performed"], 0)
        self.assertFalse(result["execution_permitted"])

    def test_simulation_is_deterministic(self):
        self.assertEqual(simulate_plan(self.plan, self.request), simulate_plan(self.plan, self.request))

    def test_rejects_invalid_or_scope_widened_plan(self):
        bad = copy.deepcopy(self.plan)
        bad["target"]["repository"] = "OTHER/REPO"
        result = simulate_plan(bad, self.request)
        self.assertEqual(result["status"], "rejected")
        self.assertIn("plan_validation_failed", result["reason_codes"])
        self.assertEqual(result["simulated_steps"], [])

    def test_rejects_plan_with_unresolved_blockers(self):
        bad = copy.deepcopy(self.plan)
        bad["blockers"] = ["missing exact path"]
        result = simulate_plan(bad)
        self.assertIn("plan_has_unresolved_blockers", result["reason_codes"])
        self.assertFalse(result["side_effects_performed"])

    def test_rejects_step_budget_overflow(self):
        result = simulate_plan(self.plan, max_steps=2)
        self.assertIn("step_budget_exceeded", result["reason_codes"])
        self.assertEqual(result["step_count"], 0)

    def test_rejects_invalid_budgets_including_bool(self):
        for budget in (0, 51, -1, True, 1.5, "4"):
            result = simulate_plan(self.plan, max_steps=budget)
            self.assertIn("step_budget_invalid", result["reason_codes"])
            self.assertFalse(result["execution_permitted"])

    def test_rejects_execution_escalation(self):
        bad = copy.deepcopy(self.plan)
        bad["execution_enabled"] = True
        result = simulate_plan(bad)
        self.assertIn("plan_validation_failed", result["reason_codes"])
        self.assertEqual(result["tool_calls_performed"], 0)

    def test_never_echoes_untrusted_plan_content(self):
        bad = copy.deepcopy(self.plan)
        bad["plan_id"] = "PRIVATE-CONTENT-DO-NOT-ECHO"
        result = simulate_plan(bad)
        self.assertIsNone(result["plan_id"])
        self.assertNotIn("PRIVATE-CONTENT-DO-NOT-ECHO", str(result))

    def test_non_object_plan_fails_closed(self):
        result = simulate_plan(None)
        self.assertEqual(result["status"], "rejected")
        self.assertFalse(result["execution_permitted"])
        self.assertFalse(result["side_effects_performed"])


if __name__ == "__main__":
    unittest.main()
