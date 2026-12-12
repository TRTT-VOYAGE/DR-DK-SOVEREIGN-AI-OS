import copy
import unittest

from scripts.validate_branch_protection_policy import load_policy, validate_policy


class BranchProtectionPolicyTests(unittest.TestCase):
    def setUp(self):
        self.policy = load_policy()

    def test_committed_policy_is_valid_and_unapplied(self):
        self.assertEqual(validate_policy(self.policy), [])
        self.assertEqual(self.policy["status"], "PROPOSED_NOT_APPLIED")
        self.assertFalse(self.policy["safety"]["settings_changed_by_this_change"])

    def test_rejects_missing_required_check(self):
        policy = copy.deepcopy(self.policy)
        policy["required_status_checks"]["contexts"].pop()
        self.assertIn(
            "required status-check contexts do not match the audited PR-wide jobs",
            validate_policy(policy),
        )

    def test_rejects_non_strict_checks(self):
        policy = copy.deepcopy(self.policy)
        policy["required_status_checks"]["strict"] = False
        self.assertIn(
            "strict status checks must be enabled in the proposal",
            validate_policy(policy),
        )

    def test_rejects_bypass_actor(self):
        policy = copy.deepcopy(self.policy)
        policy["bypass_actors"] = ["repository_admin"]
        self.assertIn("bypass actor list must be empty", validate_policy(policy))

    def test_rejects_claim_that_settings_were_applied(self):
        policy = copy.deepcopy(self.policy)
        policy["safety"]["settings_changed_by_this_change"] = True
        self.assertIn(
            "this change must not claim to apply repository settings",
            validate_policy(policy),
        )

    def test_rejects_non_pull_request_context_evidence(self):
        policy = copy.deepcopy(self.policy)
        policy["required_status_checks"]["context_evidence"][0]["trigger"] = "push"
        self.assertTrue(
            any("must run on pull_request" in error for error in validate_policy(policy))
        )


if __name__ == "__main__":
    unittest.main()
