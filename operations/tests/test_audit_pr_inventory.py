import unittest

from scripts.audit_pr_inventory import audit, validate_snapshot


def sample_snapshot():
    return {
        "schema_version": "1.0.0",
        "snapshot_at": "2026-12-24T12:00:00Z",
        "stale_after_days": 30,
        "repositories": [
            {
                "full_name": "TRTT-VOYAGE/sample",
                "pull_requests": [
                    {
                        "number": 1,
                        "title": "Add useful validator",
                        "state": "open",
                        "updated_at": "2026-12-20T12:00:00Z",
                        "url": "https://github.com/TRTT-VOYAGE/sample/pull/1",
                        "patch_sha256": "a" * 64,
                        "mergeable": True,
                        "checks_state": "success",
                        "review_state": "approved",
                    },
                    {
                        "number": 2,
                        "title": "Add useful validator",
                        "state": "open",
                        "updated_at": "2026-11-01T12:00:00Z",
                        "url": "https://github.com/TRTT-VOYAGE/sample/pull/2",
                        "patch_sha256": "a" * 64,
                        "mergeable": None,
                        "checks_state": "pending",
                        "review_state": "review_required",
                    },
                    {
                        "number": 3,
                        "title": "Different task",
                        "state": "merged",
                        "updated_at": "2026-10-01T12:00:00Z",
                        "url": "https://github.com/TRTT-VOYAGE/sample/pull/3",
                        "mergeable": True,
                        "checks_state": "success",
                        "review_state": "approved",
                    },
                ],
            }
        ],
    }


class PRInventoryAuditTests(unittest.TestCase):
    def test_accepts_valid_snapshot(self):
        self.assertEqual(validate_snapshot(sample_snapshot()), [])

    def test_rejects_timezone_naive_snapshot_time(self):
        data = sample_snapshot()
        data["snapshot_at"] = "2026-12-24T12:00:00"
        self.assertTrue(any("snapshot_at" in error for error in validate_snapshot(data)))

    def test_rejects_duplicate_pr_number_in_repository(self):
        data = sample_snapshot()
        data["repositories"][0]["pull_requests"][1]["number"] = 1
        self.assertTrue(any("duplicates PR #1" in error for error in validate_snapshot(data)))

    def test_flags_exact_patch_duplicate_without_taking_action(self):
        report = audit(sample_snapshot())
        flagged = [item for item in report["results"] if "EXACT_PATCH_DUPLICATE_CANDIDATE" in item["flags"]]
        self.assertEqual({item["number"] for item in flagged}, {1, 2})
        self.assertFalse(report["safety"]["automatic_close_or_merge"])
        self.assertEqual(report["safety"]["merge_eligibility"], "NOT DETERMINED")

    def test_flags_stale_open_pr(self):
        report = audit(sample_snapshot())
        stale = next(item for item in report["results"] if item["number"] == 2)
        self.assertIn("STALE_OPEN", stale["flags"])

    def test_flags_pending_checks_and_unknown_review(self):
        report = audit(sample_snapshot())
        item = next(item for item in report["results"] if item["number"] == 2)
        self.assertIn("CHECKS_PENDING", item["flags"])
        self.assertIn("REVIEW_NOT_VERIFIED", item["flags"])
        self.assertIn("MERGEABILITY_NOT_VERIFIED", item["flags"])

    def test_same_title_without_patch_hash_is_only_a_candidate(self):
        data = sample_snapshot()
        data["repositories"][0]["pull_requests"][0].pop("patch_sha256")
        data["repositories"][0]["pull_requests"][1].pop("patch_sha256")
        report = audit(data)
        item = next(item for item in report["results"] if item["number"] == 1)
        self.assertIn("POSSIBLE_TITLE_DUPLICATE", item["flags"])
        self.assertNotIn("EXACT_PATCH_DUPLICATE_CANDIDATE", item["flags"])

    def test_merged_pr_is_not_marked_stale(self):
        report = audit(sample_snapshot())
        item = next(item for item in report["results"] if item["number"] == 3)
        self.assertEqual(item["flags"], [])

    def test_rejects_unhashable_status_values_without_crashing(self):
        data = sample_snapshot()
        data["repositories"][0]["pull_requests"][0]["state"] = []
        data["repositories"][0]["pull_requests"][0]["checks_state"] = {}
        data["repositories"][0]["pull_requests"][0]["mergeable"] = []
        errors = validate_snapshot(data)
        self.assertTrue(any(".state" in error for error in errors))
        self.assertTrue(any(".checks_state" in error for error in errors))
        self.assertTrue(any(".mergeable" in error for error in errors))

    def test_rejects_url_that_does_not_match_pr_identity(self):
        data = sample_snapshot()
        data["repositories"][0]["pull_requests"][0]["url"] = "https://github.com/TRTT-VOYAGE/other/pull/1"
        self.assertTrue(any("exact repository and PR number" in error for error in validate_snapshot(data)))

    def test_invalid_snapshot_is_rejected(self):
        report = audit([])
        self.assertEqual(report["decision"], "REJECTED")
        self.assertEqual(report["results"], [])


if __name__ == "__main__":
    unittest.main()
