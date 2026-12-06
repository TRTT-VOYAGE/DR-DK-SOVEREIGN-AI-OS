import json
import unittest

from plan_generator import PlanRequestError, generate_plan, serialize_plan


def request(**overrides):
    value = {
        "task_id": "TASK-44-001",
        "objective": "Prepare a read-only status summary.",
        "target": {"repository": "TRTT-VOYAGE/EXAMPLE-REPO", "base_ref": "main"},
        "scope": {
            "allowed_paths": ["docs/status.md"],
            "excluded_actions": ["delete", "merge"],
            "constraints": ["No production deployment."],
        },
        "risk_tier": "low",
    }
    value.update(overrides)
    return value


class PlanGeneratorTests(unittest.TestCase):
    def test_generates_proposal_only_plan(self):
        plan = generate_plan(request())
        self.assertEqual(plan["status"], "proposed")
        self.assertFalse(plan["execution_enabled"])
        self.assertEqual(plan["target"]["repository"], "TRTT-VOYAGE/EXAMPLE-REPO")
        self.assertEqual(plan["scope"]["allowed_paths"], ["docs/status.md"])

    def test_plan_is_deterministic(self):
        self.assertEqual(serialize_plan(request()), serialize_plan(request()))

    def test_plan_id_changes_when_request_changes(self):
        first = generate_plan(request())
        second = generate_plan(request(objective="Different objective."))
        self.assertNotEqual(first["plan_id"], second["plan_id"])

    def test_steps_have_stable_ids_and_valid_dependencies(self):
        plan = generate_plan(request())
        ids = [step["step_id"] for step in plan["steps"]]
        self.assertEqual(ids, ["S01", "S02", "S03", "S04"])
        known = set(ids)
        for step in plan["steps"]:
            self.assertTrue(set(step["depends_on"]).issubset(known))
            self.assertNotIn(step["step_id"], step["depends_on"])

    def test_safety_exclusions_are_always_present(self):
        plan = generate_plan(request())
        for action in ("delete", "merge", "publish", "deploy", "secret_access", "cross_repository_write"):
            self.assertIn(action, plan["scope"]["excluded_actions"])

    def test_empty_allowed_paths_becomes_blocker(self):
        value = request(scope={"allowed_paths": [], "excluded_actions": ["delete"], "constraints": []})
        plan = generate_plan(value)
        self.assertTrue(any("allowed_paths_not_declared" in item for item in plan["blockers"]))
        self.assertIn("Blocked until", plan["steps"][1]["description"])

    def test_medium_and_high_risk_require_implementation_approval(self):
        for tier in ("medium", "high"):
            plan = generate_plan(request(risk_tier=tier))
            self.assertTrue(any("before implementation" in gate for gate in plan["approval_gates"]))

    def test_high_risk_adds_security_review(self):
        plan = generate_plan(request(risk_tier="high"))
        self.assertTrue(any("Security and privacy review" in gate for gate in plan["approval_gates"]))

    def test_rejects_unknown_request_fields(self):
        value = request()
        value["extra_target"] = "other/repo"
        with self.assertRaises(PlanRequestError):
            generate_plan(value)

    def test_rejects_malformed_repository_and_path_traversal(self):
        with self.assertRaises(PlanRequestError):
            generate_plan(request(target={"repository": "not-a-repo", "base_ref": "main"}))
        bad_scope = {"allowed_paths": ["../secrets.txt"], "excluded_actions": ["delete"], "constraints": []}
        with self.assertRaises(PlanRequestError):
            generate_plan(request(scope=bad_scope))

    def test_rejects_invalid_risk_tier_type(self):
        with self.assertRaises(PlanRequestError):
            generate_plan(request(risk_tier=[]))

    def test_rejects_duplicate_paths_and_control_characters(self):
        duplicate_scope = {"allowed_paths": ["docs/a.md", "docs/a.md"], "excluded_actions": ["delete"], "constraints": []}
        with self.assertRaises(PlanRequestError):
            generate_plan(request(scope=duplicate_scope))
        with self.assertRaises(PlanRequestError):
            generate_plan(request(objective="bad\x00objective"))

    def test_output_is_json_serializable_and_matches_output_schema_basics(self):
        plan = generate_plan(request())
        encoded = serialize_plan(request())
        self.assertEqual(json.loads(encoded), plan)
        self.assertEqual(plan["schema_version"], "1.0")
        self.assertEqual(plan["status"], "proposed")
        self.assertFalse(plan["execution_enabled"])


if __name__ == "__main__":
    unittest.main()
