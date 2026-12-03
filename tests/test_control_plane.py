import json
import tempfile
import unittest
from pathlib import Path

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
            "base_branch": "feature/drdk-phase2-control-plane",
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
        self.assertNotEqual(decision.decision, "REJECTED")

    def test_direct_default_branch_write_rejected(self):
        envelope = dict(self.envelope)
        envelope["base_branch"] = "main"
        decision = ControlPlanePolicy(self.registry).evaluate(envelope)
        self.assertEqual(decision.decision, "REJECTED")
        self.assertTrue(any("default/protected-class" in reason for reason in decision.reasons))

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


if __name__ == "__main__":
    unittest.main()
