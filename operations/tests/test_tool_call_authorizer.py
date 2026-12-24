import copy
import unittest

from tool_call_authorizer import authorize_tool_call


def policy():
    return {
        "repository": "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",
        "allowed_path_prefixes": ["docs", "schemas"],
    }


def call(**overrides):
    value = {
        "call_id": "CALL-46-001",
        "tool_name": "github.get_file",
        "operation": "file_read",
        "repository": "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",
        "path": "docs/PLAN-VALIDATOR.md",
        "risk_tier": "low",
        "cross_repository": False,
    }
    value.update(overrides)
    return value


class ToolCallAuthorizerTests(unittest.TestCase):
    def test_allows_only_in_scope_read_only_preflight(self):
        result = authorize_tool_call(call(), policy())
        self.assertEqual(result["policy_decision"], "allow_read_only_preflight")
        self.assertTrue(result["eligible"])
        self.assertFalse(result["tool_invocation_permitted"])
        self.assertFalse(result["execution_permitted"])
        self.assertFalse(result["authorization_verified"])

    def test_allows_fixed_read_only_tool_without_path(self):
        result = authorize_tool_call(call(
            tool_name="github.get_repository",
            operation="repository_read",
            path=None,
        ), policy())
        self.assertTrue(result["eligible"], result["reason_codes"])

    def test_denies_unknown_and_mutating_tools(self):
        for name, operation in (
            ("github.create_file", "file_write"),
            ("shell.exec", "command_execution"),
            ("github.merge_pull_request", "merge"),
        ):
            result = authorize_tool_call(call(tool_name=name, operation=operation, path=None), policy())
            self.assertEqual(result["policy_decision"], "deny")
            self.assertIn("tool_not_allowlisted", result["reason_codes"])

    def test_denies_wrong_operation_and_non_low_risk(self):
        result = authorize_tool_call(call(operation="file_write"), policy())
        self.assertIn("operation_not_allowlisted", result["reason_codes"])
        result = authorize_tool_call(call(risk_tier="high"), policy())
        self.assertIn("risk_tier_not_low", result["reason_codes"])

    def test_denies_repository_mismatch_and_cross_repository(self):
        result = authorize_tool_call(call(repository="OTHER/REPO"), policy())
        self.assertIn("repository_out_of_scope", result["reason_codes"])
        result = authorize_tool_call(call(cross_repository=True), policy())
        self.assertIn("cross_repository_not_permitted", result["reason_codes"])

    def test_denies_path_traversal_and_out_of_scope_paths(self):
        for path, code in (
            ("../secrets.txt", "path_invalid"),
            ("/etc/passwd", "path_invalid"),
            ("docs/../../secrets.txt", "path_invalid"),
            ("private/token.txt", "path_out_of_scope"),
        ):
            result = authorize_tool_call(call(path=path), policy())
            self.assertIn(code, result["reason_codes"])

    def test_denies_control_characters_in_paths_and_path_prefixes(self):
        for path in ("docs/notes\n.txt", "docs/notes\r.txt", "docs/notes\t.txt"):
            result = authorize_tool_call(call(path=path), policy())
            self.assertIn("path_invalid", result["reason_codes"])
            self.assertFalse(result["eligible"])

        unsafe_policy = {
            "repository": "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",
            "allowed_path_prefixes": ["docs\n"],
        }
        result = authorize_tool_call(call(), unsafe_policy)
        self.assertIn("path_policy_invalid", result["reason_codes"])
        self.assertFalse(result["eligible"])

    def test_denies_unicode_format_controls_and_line_separators(self):
        for path in (
            "docs/notes\u202e.txt",
            "docs/\u200bsecret.txt",
            "docs/notes\u0085.txt",
            "docs/notes\u2028.txt",
        ):
            result = authorize_tool_call(call(path=path), policy())
            self.assertIn("path_invalid", result["reason_codes"])
            self.assertFalse(result["eligible"])

        unsafe_policy = {
            "repository": "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",
            "allowed_path_prefixes": ["docs\u202e"],
        }
        result = authorize_tool_call(call(), unsafe_policy)
        self.assertIn("path_policy_invalid", result["reason_codes"])
        self.assertFalse(result["eligible"])

    def test_denies_malformed_policy_and_unknown_fields(self):
        result = authorize_tool_call(call(), {"repository": "x/y", "allowed_path_prefixes": [], "allow_writes": True})
        self.assertIn("policy_shape_invalid", result["reason_codes"])
        bad = call()
        bad["approved"] = True
        self.assertIn("tool_call_shape_invalid", authorize_tool_call(bad, policy())["reason_codes"])

    def test_non_string_tool_name_fails_closed(self):
        result = authorize_tool_call(call(tool_name=[]), policy())
        self.assertIn("tool_not_allowlisted", result["reason_codes"])

    def test_non_object_inputs_fail_closed(self):
        self.assertEqual(authorize_tool_call(None, policy())["policy_decision"], "deny")
        self.assertEqual(authorize_tool_call(call(), None)["policy_decision"], "deny")

    def test_every_result_keeps_invocation_disabled(self):
        for candidate in (call(), call(tool_name="unknown"), None):
            result = authorize_tool_call(candidate, policy())
            self.assertFalse(result["tool_invocation_permitted"])
            self.assertFalse(result["execution_permitted"])
            self.assertFalse(result["owner_approval_verified"])

    def test_diagnostics_are_reason_codes_not_input_echo(self):
        result = authorize_tool_call(call(call_id="PRIVATE-SECRET-CONTENT"), policy())
        self.assertNotIn("PRIVATE-SECRET-CONTENT", str(result))
        self.assertTrue(all(code.replace("_", "").isalnum() for code in result["reason_codes"]))


    def test_preflight_is_deterministic_and_does_not_mutate_inputs(self):
        candidate = call()
        scope = policy()
        candidate_before = copy.deepcopy(candidate)
        scope_before = copy.deepcopy(scope)

        first = authorize_tool_call(candidate, scope)
        second = authorize_tool_call(candidate, scope)

        self.assertEqual(first, second)
        self.assertEqual(candidate, candidate_before)
        self.assertEqual(scope, scope_before)

        malformed_candidate = call()
        malformed_candidate["unexpected"] = {"nested": ["value"]}
        malformed_scope = {
            "repository": "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",
            "allowed_path_prefixes": ["docs"],
            "unexpected": True,
        }
        malformed_candidate_before = copy.deepcopy(malformed_candidate)
        malformed_scope_before = copy.deepcopy(malformed_scope)

        authorize_tool_call(malformed_candidate, malformed_scope)
        self.assertEqual(malformed_candidate, malformed_candidate_before)
        self.assertEqual(malformed_scope, malformed_scope_before)


if __name__ == "__main__":
    unittest.main()
