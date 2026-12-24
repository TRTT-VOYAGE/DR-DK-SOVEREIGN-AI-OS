import unittest
from unittest.mock import patch

from scripts.collect_public_pr_snapshot import (
    CollectorError,
    collect_snapshot,
)


def repo_metadata(name="TRTT-VOYAGE/sample"):
    return {"full_name": name, "private": False, "visibility": "public"}


def pr(number=1, state="open", merged_at=None):
    return {
        "number": number,
        "title": f"Useful task {number}",
        "state": state,
        "merged_at": merged_at,
        "updated_at": "2026-12-24T10:00:00Z",
        "html_url": f"https://github.com/TRTT-VOYAGE/sample/pull/{number}",
    }


class PublicPRSnapshotCollectorTests(unittest.TestCase):
    @patch("scripts.collect_public_pr_snapshot._request_json")
    def test_collects_explicit_public_repository_and_keeps_gates_unknown(self, request):
        request.side_effect = [
            repo_metadata(),
            [pr(2), pr(1, state="closed", merged_at="2026-12-20T00:00:00Z")],
        ]
        snapshot = collect_snapshot(["TRTT-VOYAGE/sample"])
        self.assertEqual(snapshot["repositories"][0]["full_name"], "TRTT-VOYAGE/sample")
        prs = snapshot["repositories"][0]["pull_requests"]
        self.assertEqual([item["number"] for item in prs], [1, 2])
        self.assertEqual(prs[0]["state"], "merged")
        self.assertIsNone(prs[0]["mergeable"])
        self.assertEqual(prs[0]["checks_state"], "unknown")
        self.assertEqual(prs[0]["review_state"], "unknown")
        self.assertEqual(request.call_count, 2)

    @patch("scripts.collect_public_pr_snapshot._request_json")
    def test_paginates_when_a_page_contains_100_prs(self, request):
        first_page = [pr(number) for number in range(1, 101)]
        request.side_effect = [repo_metadata(), first_page, [pr(101)]]
        snapshot = collect_snapshot(["TRTT-VOYAGE/sample"])
        prs = snapshot["repositories"][0]["pull_requests"]
        self.assertEqual(len(prs), 101)
        self.assertEqual(prs[-1]["number"], 101)
        self.assertEqual(request.call_count, 3)

    @patch("scripts.collect_public_pr_snapshot._request_json")
    def test_refuses_private_repository_before_listing_prs(self, request):
        request.return_value = {"full_name": "TRTT-VOYAGE/sample", "private": True, "visibility": "private"}
        with self.assertRaises(CollectorError):
            collect_snapshot(["TRTT-VOYAGE/sample"])
        self.assertEqual(request.call_count, 1)

    def test_requires_explicit_repository(self):
        with self.assertRaises(CollectorError):
            collect_snapshot([])

    def test_rejects_duplicate_repository_names(self):
        with self.assertRaises(CollectorError):
            collect_snapshot(["TRTT-VOYAGE/sample", "trtt-voyage/SAMPLE"])

    def test_rejects_invalid_repository_name(self):
        with self.assertRaises(CollectorError):
            collect_snapshot(["https://github.com/TRTT-VOYAGE/sample"])

    def test_rejects_non_positive_stale_window(self):
        with self.assertRaises(CollectorError):
            collect_snapshot(["TRTT-VOYAGE/sample"], 0)

    @patch("scripts.collect_public_pr_snapshot._request_json")
    def test_rejects_identity_mismatch(self, request):
        request.return_value = repo_metadata("someone-else/sample")
        with self.assertRaises(CollectorError):
            collect_snapshot(["TRTT-VOYAGE/sample"])

    @patch("scripts.collect_public_pr_snapshot._request_json")
    def test_rejects_pull_request_url_for_another_repository(self, request):
        wrong_pr = pr()
        wrong_pr["html_url"] = "https://github.com/other/repository/pull/1"
        request.side_effect = [repo_metadata(), [wrong_pr]]
        with self.assertRaises(CollectorError):
            collect_snapshot(["TRTT-VOYAGE/sample"])


if __name__ == "__main__":
    unittest.main()
