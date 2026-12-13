import json
import unittest
from pathlib import Path

from scripts.validate_governance_contracts import (
    validate_all,
    validate_approval,
    validate_audit_event,
    validate_governance_policy,
    validate_task,
    validate_transition,
)

ROOT = Path(__file__).resolve().parents[2]


def load_example(name):
    return json.loads((ROOT / "resources" / "examples" / name).read_text(encoding="utf-8"))


class GovernanceContractTests(unittest.TestCase):
    def setUp(self):
        self.policy = load_example("governance-policy.json")
        self.task = load_example("task-lifecycle.json")
        self.approval = load_example("approval-gate.pending.json")
        self.audit = load_example("audit-event.json")

    def test_all_schemas_and_examples_validate(self):
        self.assertEqual(validate_all(), [])

    def test_policy_enforces_first_party_scope(self):
        self.policy["repository_scope"]["external_repositories_allowed"] = True
        self.assertTrue(any("first-party" in error for error in validate_governance_policy(self.policy)))

    def test_policy_requires_feature_branches_and_owner_merge(self):
        self.policy["change_policy"]["merge_by_agent"] = True
        self.assertTrue(validate_governance_policy(self.policy))

    def test_policy_requires_secret_value_exclusion(self):
        self.policy["security_policy"]["secret_values_allowed"] = True
        self.assertTrue(validate_governance_policy(self.policy))

    def test_task_rejects_non_trtt_repository(self):
        self.task["repository"] = "someone-else/private-repo"
        self.assertTrue(validate_task(self.task))

    def test_task_rejects_trigger_outside_range(self):
        self.task["trigger_id"] = 51
        self.assertTrue(validate_task(self.task))

    def test_task_rejects_invalid_state(self):
        self.task["status"] = "merged"
        self.assertTrue(validate_task(self.task))

    def test_task_rejects_non_feature_branch(self):
        self.task["branch"] = "main"
        self.assertTrue(validate_task(self.task))

    def test_protected_action_requires_owner_approval(self):
        self.task["requested_action"] = "live_publish"
        self.task["approval_required"] = False
        self.task["approval_status"] = "not_required"
        self.assertTrue(any("approval gate" in error for error in validate_task(self.task)))

    def test_high_risk_task_requires_owner_approval(self):
        self.task["risk_tier"] = "high"
        self.task["approval_required"] = False
        self.assertTrue(any("high-risk" in error for error in validate_task(self.task)))

    def test_approved_task_requires_approval_id(self):
        self.task["approval_status"] = "approved"
        self.assertTrue(any("approval_id" in error for error in validate_task(self.task)))

    def test_valid_lifecycle_transitions(self):
        self.assertEqual(validate_transition("proposed", "queued"), [])
        self.assertEqual(validate_transition("verification_pending", "pr_open"), [])

    def test_invalid_lifecycle_transitions(self):
        self.assertTrue(validate_transition("proposed", "completed"))
        self.assertTrue(validate_transition("completed", "in_progress"))

    def test_pending_owner_approval_record_is_valid(self):
        self.assertEqual(validate_approval(self.approval), [])

    def test_approved_record_requires_owner_decision_and_evidence(self):
        approved = dict(self.approval, status="approved", decision_at="2026-12-01T20:10:00Z", evidence_url="https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/pull/1")
        self.assertEqual(validate_approval(approved), [])

    def test_non_owner_cannot_approve(self):
        self.approval["approver"] = "DIAMOND KING"
        self.assertTrue(any("only DIAMOND RAJA" in error for error in validate_approval(self.approval)))

    def test_audit_rejects_secret_values(self):
        self.audit["secret_values_recorded"] = True
        self.assertTrue(any("never be recorded" in error for error in validate_audit_event(self.audit)))

    def test_audit_rejects_malformed_commit_sha(self):
        self.audit["commit_sha"] = "1234"
        self.assertTrue(any("full lowercase Git SHA" in error for error in validate_audit_event(self.audit)))

    def test_audit_rejects_unknown_fields(self):
        self.audit["token"] = "must-not-be-recorded"
        self.assertTrue(any("unexpected field" in error for error in validate_audit_event(self.audit)))


if __name__ == "__main__":
    unittest.main()
