import json
import unittest

from control_plane.policy_engine import ControlPlanePolicy


class ControlPlanePolicyTests(unittest.TestCase):
    def setUp(self):
        self.registry = {
            "global_safety": {
                "delete_operations_enabled": False,
                "force_push_enabled": False,
                "default_branch_writes_allowed": False,
                "automatic_overwrite_allowed": False,
                "secret_values_accessed": False,
                "live_publishing_enabled": False,
                "production_deployment_enabled": False,
            },
            "repository_records": [{
                "repository": "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",
                "runtime_enabled": False,
                "allowed_operations": ["inspect", "dry_run", "plan"],
            }],
        }
        self.envelope = {
            "request_id": "DRDK-TEST-001",
            "actor": "owner-test",
            "target_repository": "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",
            "base_branch": "main",
            "feature_branch": "feature/drdk-phase2-control-plane",
            "task_type": "dry_run",
            "scope": ["control_plane/"],
            "acceptance_criteria": ["Policy validation passes"],
            "approval_level": "read_only",
            "idempotency_key": "drdk:test:001",
            "requested_at": "2026-12-03T15:30:00Z",
            "source_refs": ["https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS"],
        }

    def test_read_only_dry_run_allowed(self):
        decision = ControlPlanePolicy(self.registry).evaluate(self.envelope)
        self.assertEqual(decision.decision, "ALLOWED_READ_ONLY")

    def test_main_is_valid_pull_request_base_for_feature_branch_work(self):
        envelope = dict(self.envelope)
        envelope["approval_level"] = "draft_pr"
        envelope["feature_branch"] = "feature/osai-policy-fix"
        decision = ControlPlanePolicy(self.registry).evaluate(envelope)
        self.assertEqual(decision.decision, "AWAITING_STEP_APPROVAL")

    def test_write_proposal_requires_distinct_feature_branch(self):
        envelope = dict(self.envelope)
        envelope["approval_level"] = "feature_branch"
        envelope["feature_branch"] = "main"
        decision = ControlPlanePolicy(self.registry).evaluate(envelope)
        self.assertEqual(decision.decision, "REJECTED")
        self.assertTrue(any("feature/*" in reason or "safe, distinct" in reason for reason in decision.reasons))

    def test_feature_branch_cannot_equal_pr_base(self):
        envelope = dict(self.envelope)
        envelope["approval_level"] = "draft_pr"
        envelope["feature_branch"] = "main"
        decision = ControlPlanePolicy(self.registry).evaluate(envelope)
        self.assertEqual(decision.decision, "REJECTED")

    def test_feature_branch_rejects_path_traversal_segments(self):
        envelope = dict(self.envelope)
        envelope["approval_level"] = "feature_branch"
        envelope["feature_branch"] = "feature/../main"
        decision = ControlPlanePolicy(self.registry).evaluate(envelope)
        self.assertEqual(decision.decision, "REJECTED")

    def test_unknown_repository_rejected(self):
        envelope = dict(self.envelope)
        envelope["target_repository"] = "TRTT-VOYAGE/not-allowlisted"
        decision = ControlPlanePolicy(self.registry).evaluate(envelope)
        self.assertEqual(decision.decision, "REJECTED")

    def test_protected_action_requires_separate_authorization(self):
        envelope = dict(self.envelope)
        envelope["approval_level"] = "merge"
        decision = ControlPlanePolicy(self.registry).evaluate(envelope)
        self.assertEqual(decision.decision, "REJECTED")

    def test_unsafe_global_gate_rejected(self):
        registry = json.loads(json.dumps(self.registry))
        registry["global_safety"]["live_publishing_enabled"] = True
        decision = ControlPlanePolicy(registry).evaluate(self.envelope)
        self.assertEqual(decision.decision, "REJECTED")

    def test_scope_rejects_absolute_posix_path(self):
        envelope = dict(self.envelope, scope=["/etc/passwd"])
        decision = ControlPlanePolicy(self.registry).evaluate(envelope)
        self.assertEqual(decision.decision, "REJECTED")

    def test_scope_rejects_windows_separator_and_drive(self):
        for unsafe_path in (r"control_plane\\policy.py", "C:/Windows/system.ini"):
            with self.subTest(path=unsafe_path):
                envelope = dict(self.envelope, scope=[unsafe_path])
                self.assertEqual(ControlPlanePolicy(self.registry).evaluate(envelope).decision, "REJECTED")

    def test_scope_rejects_parent_and_dot_segments(self):
        for unsafe_path in ("../secrets.txt", "control_plane/../secrets.txt", "./control_plane", "control_plane/."):
            with self.subTest(path=unsafe_path):
                envelope = dict(self.envelope, scope=[unsafe_path])
                self.assertEqual(ControlPlanePolicy(self.registry).evaluate(envelope).decision, "REJECTED")

    def test_scope_rejects_empty_or_non_string_entries(self):
        for unsafe_scope in ([], [""], [None], [7], ["control_plane//policy.py"], ["control_plane/"] * 2):
            with self.subTest(scope=unsafe_scope):
                envelope = dict(self.envelope, scope=unsafe_scope)
                self.assertEqual(ControlPlanePolicy(self.registry).evaluate(envelope).decision, "REJECTED")

    def test_scope_accepts_repository_relative_directory_and_file_paths(self):
        for safe_scope in (["control_plane/"], ["control_plane/policy_engine.py"], ["docs", "tests/test_control_plane.py"]):
            with self.subTest(scope=safe_scope):
                envelope = dict(self.envelope, scope=safe_scope)
                self.assertEqual(ControlPlanePolicy(self.registry).evaluate(envelope).decision, "ALLOWED_READ_ONLY")

    def test_non_object_envelope_is_rejected(self):
        decision = ControlPlanePolicy(self.registry).evaluate(["not", "an", "object"])
        self.assertEqual(decision.decision, "REJECTED")


if __name__ == "__main__":
    unittest.main()
