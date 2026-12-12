import copy
import unittest

from plan_generator import generate_plan
from plan_validator import validate_plan


def request(risk_tier="low"):
    return {
        "task_id": "TASK-45-001",
        "objective": "Prepare a scoped, read-only status summary.",
        "target": {"repository": "TRTT-VOYAGE/EXAMPLE-REPO", "base_ref": "main"},
        "scope": {
            "allowed_paths": ["docs/status.md"],
            "excluded_actions": ["delete", "merge"],
            "constraints": ["No production deployment."],
        },
        "risk_tier": risk_tier,
    }


class PlanValidatorTests(unittest.TestCase):
    def setUp(self):
        self.request = request()
        self.plan = generate_plan(self.request)

    def test_accepts_generator_output_bound_to_request(self):
        result = validate_plan(self.plan, self.request)
        self.assertTrue(result["valid"], result["errors"])
        self.assertFalse(result["execution_permitted"])

    def test_rejects_non_object_and_extra_fields(self):
        self.assertIn("plan_not_object", validate_plan(None)["errors"])
        bad = copy.deepcopy(self.plan)
        bad["untrusted_extra"] = "value"
        self.assertIn("plan_shape_invalid", validate_plan(bad)["errors"])

    def test_rejects_execution_or_status_escalation(self):
        bad = copy.deepcopy(self.plan)
        bad["execution_enabled"] = True
        bad["status"] = "approved"
        errors = validate_plan(bad)["errors"]
        self.assertIn("execution_must_remain_disabled", errors)
        self.assertIn("status_not_proposed", errors)

    def test_rejects_missing_mandatory_exclusions(self):
        bad = copy.deepcopy(self.plan)
        bad["scope"]["excluded_actions"].remove("deploy")
        self.assertIn("mandatory_exclusions_missing", validate_plan(bad)["errors"])

    def test_rejects_target_and_scope_widening(self):
        bad = copy.deepcopy(self.plan)
        bad["target"]["repository"] = "OTHER-ORG/OTHER-REPO"
        bad["scope"]["allowed_paths"] = ["docs/status.md", "secrets/token.txt"]
        errors = validate_plan(bad, self.request)["errors"]
        self.assertIn("target_mismatch", errors)
        self.assertIn("allowed_paths_widened_or_changed", errors)

    def test_rejects_dependency_unknown_self_and_order_errors(self):
        for dependency, expected in (("S99", "dependency_unknown"), ("S01", "dependency_self_reference")):
            bad = copy.deepcopy(self.plan)
            bad["steps"][0]["depends_on"] = [dependency]
            self.assertIn(expected, validate_plan(bad)["errors"])
        bad = copy.deepcopy(self.plan)
        bad["steps"][1]["depends_on"] = ["S03"]
        self.assertIn("dependency_order_invalid", validate_plan(bad)["errors"])

    def test_rejects_non_string_dependency_without_crashing(self):
        bad = copy.deepcopy(self.plan)
        bad["steps"][0]["depends_on"] = [["S02"]]
        self.assertIn("dependencies_invalid", validate_plan(bad)["errors"])

    def test_rejects_duplicate_step_ids(self):
        bad = copy.deepcopy(self.plan)
        bad["steps"][1]["step_id"] = bad["steps"][0]["step_id"]
        self.assertIn("duplicate_step_ids", validate_plan(bad)["errors"])

    def test_rejects_cycles(self):
        bad = copy.deepcopy(self.plan)
        bad["steps"][0]["depends_on"] = ["S04"]
        bad["steps"][3]["depends_on"] = ["S03"]
        errors = validate_plan(bad)["errors"]
        self.assertIn("dependency_order_invalid", errors)
        self.assertIn("dependency_cycle", errors)

    def test_requires_risk_gates(self):
        high_request = request("high")
        high_plan = generate_plan(high_request)
        high_plan["approval_gates"] = []
        errors = validate_plan(high_plan, high_request)["errors"]
        self.assertIn("implementation_approval_gate_missing", errors)
        self.assertIn("security_review_gate_missing", errors)

    def test_rejects_unsafe_paths_and_malformed_fields(self):
        bad = copy.deepcopy(self.plan)
        bad["scope"]["allowed_paths"] = ["../private.txt"]
        self.assertIn("allowed_path_unsafe", validate_plan(bad)["errors"])
        bad = copy.deepcopy(self.plan)
        bad["steps"][0]["expected_evidence"] = []
        self.assertIn("expected_evidence_invalid", validate_plan(bad)["errors"])

    def test_report_never_grants_execution_and_uses_reason_codes(self):
        bad = copy.deepcopy(self.plan)
        bad["objective"] = "secret-value"
        result = validate_plan(bad, self.request)
        self.assertFalse(result["valid"])
        self.assertFalse(result["execution_permitted"])
        self.assertTrue(all(error.replace("_", "").isalnum() for error in result["errors"]))
        self.assertNotIn("secret-value", str(result))


if __name__ == "__main__":
    unittest.main()
