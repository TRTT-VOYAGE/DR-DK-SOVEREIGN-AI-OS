import copy
import json
import unittest
from pathlib import Path

from scripts.validate_kings_trigger_state import (
    validate_all, validate_record, validate_transition,
)

ROOT = Path(__file__).resolve().parents[1]
EXAMPLE = json.loads((ROOT / "examples/kings-trigger-task.v1.json").read_text(encoding="utf-8"))


class KingsTriggerStateTests(unittest.TestCase):
    def setUp(self):
        self.record = copy.deepcopy(EXAMPLE)

    def test_schema_and_example_validate(self):
        self.assertEqual(validate_all(), [])

    def test_rejects_external_repository(self):
        self.record["repository"] = "someone-else/repo"
        self.assertTrue(any("outside the authorized" in e for e in validate_record(self.record)))

    def test_rejects_unknown_fields_and_secret_like_fields(self):
        self.record["api_token"] = "never-store"
        self.assertTrue(any("unexpected field" in e for e in validate_record(self.record)))

    def test_rejects_duplicate_idempotency_key_shape(self):
        self.record["idempotency_key"] = "x"
        self.assertTrue(any("idempotency_key" in e for e in validate_record(self.record)))

    def test_rejects_unsafe_path_traversal(self):
        self.record["allowed_paths"] = ["../outside.txt"]
        self.assertTrue(any("safe repository-relative" in e for e in validate_record(self.record)))

    def test_rejects_non_feature_branch(self):
        self.record["branch"] = "main"
        self.assertTrue(any("feature/" in e for e in validate_record(self.record)))

    def test_pr_open_requires_commit_and_pr_evidence(self):
        self.record["status"] = "pr_open"
        self.assertTrue(any("pr_open requires" in e for e in validate_record(self.record)))

    def test_protected_action_requires_explicit_approval_state(self):
        self.record["required_approval"] = ["production_deploy"]
        self.record["approval_status"] = "not_required"
        self.assertTrue(any("cannot have approval_status" in e for e in validate_record(self.record)))

    def test_high_risk_requires_approval(self):
        self.record["risk_tier"] = "high"
        self.record["required_approval"] = []
        self.assertTrue(any("high-risk" in e for e in validate_record(self.record)))

    def test_approved_state_requires_https_evidence(self):
        self.record["approval_status"] = "approved"
        self.record["approval_evidence"] = "http://example.test/approval"
        self.assertTrue(any("HTTPS" in e for e in validate_record(self.record)))

    def test_rejects_timezone_free_timestamp(self):
        self.record["updated_at"] = "2026-12-01T19:00:00"
        self.assertTrue(any("updated_at" in e for e in validate_record(self.record)))

    def test_acceptance_check_ids_are_unique(self):
        self.record["acceptance_checks"].append(copy.deepcopy(self.record["acceptance_checks"][0]))
        self.assertTrue(any("IDs must be unique" in e for e in validate_record(self.record)))

    def test_valid_transitions(self):
        self.assertEqual(validate_transition("queued", "in_progress"), [])
        self.assertEqual(validate_transition("pr_open", "completed"), [])

    def test_terminal_states_cannot_reopen(self):
        self.assertTrue(validate_transition("completed", "in_progress"))
        self.assertTrue(validate_transition("cancelled", "queued"))


if __name__ == "__main__":
    unittest.main()
