import copy
import json
import unittest

from scripts.validate_read_only_metadata_api_proposal import PROPOSAL, validate


class ReadOnlyMetadataApiProposalTests(unittest.TestCase):
    def setUp(self):
        self.proposal = json.loads(PROPOSAL.read_text(encoding="utf-8"))

    def test_baseline_proposal_is_valid(self):
        self.assertEqual(validate(self.proposal), [])

    def test_runtime_cannot_be_enabled(self):
        item = copy.deepcopy(self.proposal)
        item["runtime_enabled"] = True
        self.assertIn("runtime must remain disabled", validate(item))

    def test_enrollment_cannot_be_enabled(self):
        item = copy.deepcopy(self.proposal)
        item["enrollment_status"] = "enrolled"
        self.assertIn("proposal must remain not enrolled", validate(item))

    def test_write_methods_are_rejected(self):
        item = copy.deepcopy(self.proposal)
        item["allowed_methods"] = ["GET", "POST"]
        self.assertIn("only GET is allowed", validate(item))

    def test_endpoint_expansion_is_rejected(self):
        item = copy.deepcopy(self.proposal)
        item["allowed_endpoints"].append("GET /repos/TRTT-VOYAGE/example/contents")
        self.assertIn(
            "endpoint allowlist must contain only the two exact public pilot GET routes",
            validate(item),
        )

    def test_repository_identity_and_id_must_match(self):
        item = copy.deepcopy(self.proposal)
        item["repository_allowlist"][0]["repository_id"] = 1
        self.assertIn("repository allowlist must contain only the verified public pilot", validate(item))

    def test_private_repositories_require_separate_approval(self):
        item = copy.deepcopy(self.proposal)
        item["private_repository_extension"]["separate_approval_required"] = False
        self.assertIn("private repository access requires separate approval", validate(item))

    def test_private_scope_cannot_add_branch_endpoint_or_contents_permission(self):
        item = copy.deepcopy(self.proposal)
        item["private_repository_extension"]["permitted_endpoint_if_separately_approved"] += "/branches/main"
        self.assertIn("future private scope must be limited to repository metadata endpoint", validate(item))

    def test_unknown_fields_fail_closed(self):
        item = copy.deepcopy(self.proposal)
        item["extra_permission"] = "contents:read"
        self.assertIn("proposal keys must match the strict allowlist", validate(item))


if __name__ == "__main__":
    unittest.main()
