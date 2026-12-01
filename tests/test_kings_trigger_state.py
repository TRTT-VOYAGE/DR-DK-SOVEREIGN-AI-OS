import copy
import json
import unittest
from pathlib import Path

from scripts.validate_kings_trigger_state import EXAMPLE, validate_record, validate_schema_shape


class KingsTriggerStateTests(unittest.TestCase):
    def setUp(self):
        self.record = json.loads(EXAMPLE.read_text(encoding="utf-8"))

    def test_schema_shape_and_example_are_valid(self):
        self.assertEqual(validate_schema_shape(), [])
        self.assertEqual(validate_record(self.record), [])

    def test_rejects_missing_task_id(self):
        record = copy.deepcopy(self.record)
        del record["task_id"]
        self.assertTrue(any("task_id" in error for error in validate_record(record)))

    def test_rejects_unknown_fields(self):
        record = dict(self.record, token="never-store-secret-values")
        self.assertTrue(any("unexpected field" in error for error in validate_record(record)))

    def test_rejects_non_first_party_repository(self):
        record = dict(self.record, repository="OTHER-ORG/private")
        self.assertTrue(any("canonical TRTT-VOYAGE" in error for error in validate_record(record)))

    def test_rejects_invalid_trigger_and_macro_stage(self):
        record = dict(self.record, trigger_id=101, macro_stage=7)
        errors = validate_record(record)
        self.assertTrue(any("trigger_id" in error for error in errors))
        self.assertTrue(any("macro_stage" in error for error in errors))

    def test_rejects_non_feature_branch(self):
        record = dict(self.record, branch="main")
        self.assertTrue(any("feature/" in error for error in validate_record(record)))

    def test_rejects_invalid_head_sha(self):
        record = dict(self.record, head_sha="1234")
        self.assertTrue(any("head_sha" in error for error in validate_record(record)))

    def test_protected_action_requires_owner_approval(self):
        record = dict(self.record, requested_action="production_deploy", approval_required=False, approval_status="not_required")
        errors = validate_record(record)
        self.assertTrue(any("protected action" in error for error in errors))

    def test_high_risk_requires_owner_approval(self):
        record = dict(self.record, risk_tier="high", approval_required=False, approval_status="not_required")
        errors = validate_record(record)
        self.assertTrue(any("high-risk" in error for error in errors))

    def test_approved_state_requires_evidence(self):
        record = dict(self.record, approval_required=True, approval_status="approved", approval_evidence=None)
        self.assertTrue(any("approval evidence" in error for error in validate_record(record)))

    def test_idempotency_key_is_mandatory_and_safe(self):
        record = dict(self.record, idempotency_key="short")
        self.assertTrue(any("idempotency_key" in error for error in validate_record(record)))

    def test_invalid_status_is_rejected(self):
        record = dict(self.record, status="merged")
        self.assertTrue(any("status" in error for error in validate_record(record)))


if __name__ == "__main__":
    unittest.main()
