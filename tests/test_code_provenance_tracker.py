import copy
import unittest

from scripts.code_provenance_tracker import build_report, validate_report


class CodeProvenanceTrackerTests(unittest.TestCase):
    def setUp(self):
        self.provenance = {"records": [
            {"repository": "TRTT-VOYAGE/react-fork", "classification": "FORK",
             "upstream": "facebook/react", "license": "MIT", "verification": "GitHub API metadata"},
            {"repository": "TRTT-VOYAGE/original-tool", "classification": "FIRST_PARTY_CANDIDATE",
             "verification": "GitHub API reports fork=false"},
        ]}
        self.fork_map = {"repositories": [
            {"repository": "TRTT-VOYAGE/react-fork", "fork": True,
             "parent_repository": "facebook/react",
             "repository_license": {"spdx_id": "MIT"}, "parent_license": {"spdx_id": "MIT"},
             "metadata_status": "FETCHED"},
            {"repository": "TRTT-VOYAGE/unknown-fork", "fork": True,
             "parent_repository": None,
             "repository_license": {"spdx_id": "NOASSERTION"}, "parent_license": {"spdx_id": None},
             "metadata_status": "FETCHED"},
        ]}

    def test_merges_sources_without_claiming_authorship_or_rights(self):
        report = build_report(self.provenance, self.fork_map)
        self.assertEqual(report["counts"]["total_records"], 3)
        self.assertEqual(report["counts"]["forks"], 2)
        self.assertEqual(report["counts"]["first_party_candidates"], 1)
        row = next(x for x in report["records"] if x["repository"].endswith("react-fork"))
        self.assertEqual(row["upstream_repository"], "facebook/react")
        self.assertEqual(row["repository_license"]["status"], "METADATA_PRESENT")
        self.assertEqual(row["rights_decision"], "NOT_APPROVED")
        self.assertEqual(row["promotion_status"], "HOLD")
        self.assertEqual(row["authorship_review"], "NOT_ASSESSED")

    def test_noassertion_is_unknown_not_approval(self):
        report = build_report(self.provenance, self.fork_map)
        row = next(x for x in report["records"] if x["repository"].endswith("unknown-fork"))
        self.assertEqual(row["repository_license"]["status"], "UNKNOWN")
        self.assertIsNone(row["repository_license"]["github_spdx_id"])
        self.assertIn("UPSTREAM_NOT_RECORDED", row["review_flags"])
        self.assertIn("UPSTREAM_LICENSE_UNKNOWN", row["review_flags"])
        self.assertEqual(row["rights_decision"], "NOT_APPROVED")

    def test_upstream_conflict_is_flagged(self):
        provenance = copy.deepcopy(self.provenance)
        provenance["records"][0]["upstream"] = "other/react"
        report = build_report(provenance, self.fork_map)
        row = next(x for x in report["records"] if x["repository"].endswith("react-fork"))
        self.assertTrue(row["upstream_identity_conflict"])
        self.assertIn("UPSTREAM_IDENTITY_CONFLICT", row["review_flags"])

    def test_license_conflict_is_flagged_not_resolved(self):
        provenance = copy.deepcopy(self.provenance)
        provenance["records"][0]["license"] = "Apache-2.0"
        report = build_report(provenance, self.fork_map)
        row = next(x for x in report["records"] if x["repository"].endswith("react-fork"))
        self.assertTrue(row["repository_license"]["metadata_conflict"])
        self.assertIn("REPOSITORY_LICENSE_METADATA_CONFLICT", row["review_flags"])

    def test_duplicate_provenance_identity_is_rejected(self):
        provenance = copy.deepcopy(self.provenance)
        provenance["records"].append(copy.deepcopy(provenance["records"][0]))
        with self.assertRaises(ValueError):
            build_report(provenance, self.fork_map)

    def test_duplicate_fork_metadata_identity_is_rejected(self):
        fork_map = copy.deepcopy(self.fork_map)
        fork_map["repositories"].append(copy.deepcopy(fork_map["repositories"][0]))
        with self.assertRaises(ValueError):
            build_report(self.provenance, fork_map)

    def test_non_fork_in_fork_metadata_map_is_rejected(self):
        fork_map = copy.deepcopy(self.fork_map)
        fork_map["repositories"][0]["fork"] = False
        with self.assertRaises(ValueError):
            build_report(self.provenance, fork_map)

    def test_validator_rejects_approval_or_promotion(self):
        report = build_report(self.provenance, self.fork_map)
        self.assertEqual(validate_report(report), [])
        unsafe = copy.deepcopy(report)
        unsafe["records"][0]["rights_decision"] = "APPROVED"
        self.assertTrue(any("rights decision" in x for x in validate_report(unsafe)))
        unsafe = copy.deepcopy(report)
        unsafe["records"][0]["promotion_status"] = "PROMOTED"
        self.assertTrue(any("promotion status" in x for x in validate_report(unsafe)))

    def test_inputs_are_not_mutated(self):
        provenance = copy.deepcopy(self.provenance)
        fork_map = copy.deepcopy(self.fork_map)
        build_report(provenance, fork_map)
        self.assertEqual(provenance, self.provenance)
        self.assertEqual(fork_map, self.fork_map)


if __name__ == "__main__":
    unittest.main()
