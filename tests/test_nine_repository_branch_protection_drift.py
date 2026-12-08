import copy
import json
import unittest
from unittest.mock import Mock

from scripts.nine_repository_branch_protection_drift import (
    OWNER,
    REPOSITORIES,
    ApiReadError,
    MonitorError,
    _request_json,
    compare_snapshots,
    collect_live_snapshot,
    validate_snapshot,
)


def snapshot():
    return {
        "schema_version": 1,
        "owner": OWNER,
        "target_branch": "main",
        "captured_at": "fixture",
        "repositories": [
            {
                "full_name": f"{OWNER}/{name}",
                "repository_status": "observed",
                "visibility": "public",
                "default_branch": "main",
                "archived": False,
                "main_commit_sha": "a" * 40,
                "branch_status": "observed",
                "branch_protection": {
                    "protected": False,
                    "required_status_checks_status": "observed",
                    "required_status_checks_enforcement": "off",
                    "required_status_check_contexts": [],
                },
                "rulesets": {"status": "observed", "items": []},
            }
            for name in REPOSITORIES
        ],
    }


class Response:
    def __init__(self, payload, url="https://api.github.com/test"):
        self.payload = json.dumps(payload).encode("utf-8")
        self.url = url

    def __enter__(self):
        return self

    def __exit__(self, *_):
        return False

    def geturl(self):
        return self.url

    def read(self, _limit):
        return self.payload


class NineRepositoryProtectionDriftTests(unittest.TestCase):
    def test_contract_contains_exactly_nine_unique_repositories(self):
        data = snapshot()
        validate_snapshot(data)
        names = [item["full_name"] for item in data["repositories"]]
        self.assertEqual(len(names), 9)
        self.assertEqual(len(set(names)), 9)

    def test_rejects_missing_or_duplicate_repository(self):
        data = snapshot()
        data["repositories"].pop()
        with self.assertRaisesRegex(MonitorError, "exact repositories once"):
            validate_snapshot(data)
        data = snapshot()
        data["repositories"][-1]["full_name"] = data["repositories"][0]["full_name"]
        with self.assertRaisesRegex(MonitorError, "exact repositories once"):
            validate_snapshot(data)

    def test_rejects_unexpected_owner_or_branch(self):
        data = snapshot()
        data["owner"] = "someone-else"
        with self.assertRaisesRegex(MonitorError, "owner or target branch"):
            validate_snapshot(data)

    def test_detects_protection_flag_drift(self):
        before = snapshot()
        after = snapshot()
        after["repositories"][1]["branch_protection"]["protected"] = True
        result = compare_snapshots(before, after)
        self.assertEqual(result["overall"], "DRIFT_DETECTED")
        self.assertEqual(result["counts"]["DRIFT"], 1)
        self.assertIn("protected:", result["repositories"][1]["drift"][0])

    def test_detects_required_check_context_drift(self):
        before = snapshot()
        after = snapshot()
        after["repositories"][0]["branch_protection"]["required_status_check_contexts"] = ["CI"]
        result = compare_snapshots(before, after)
        self.assertEqual(result["repositories"][0]["state"], "DRIFT")

    def test_detects_ruleset_inventory_or_enforcement_drift(self):
        before = snapshot()
        after = snapshot()
        after["repositories"][0]["rulesets"]["items"] = [
            {"id": 99, "name": "main", "target": "branch", "enforcement": "active"}
        ]
        result = compare_snapshots(before, after)
        self.assertEqual(result["repositories"][0]["state"], "DRIFT")


    def test_missing_required_check_metadata_is_unknown_not_false_drift(self):
        before = snapshot()
        after = snapshot()
        after["repositories"][0]["branch_protection"]["required_status_checks_status"] = "unavailable"
        after["repositories"][0]["branch_protection"]["required_status_checks_enforcement"] = None
        result = compare_snapshots(before, after)
        self.assertEqual(result["repositories"][0]["state"], "UNKNOWN")
        self.assertEqual(result["counts"]["DRIFT"], 0)

    def test_unavailable_private_rulesets_are_unknown_not_empty(self):
        before = snapshot()
        after = snapshot()
        for data in (before, after):
            data["repositories"][6]["visibility"] = "private"
            data["repositories"][6]["rulesets"] = {
                "status": "unavailable", "reason": "403", "items": []
            }
        result = compare_snapshots(before, after)
        self.assertEqual(result["repositories"][6]["state"], "UNKNOWN")
        self.assertEqual(result["counts"]["DRIFT"], 0)
        self.assertIn("rulesets", result["repositories"][6]["unknown"][0])

    def test_main_commit_change_is_not_protection_drift(self):
        before = snapshot()
        after = snapshot()
        after["repositories"][0]["main_commit_sha"] = "b" * 40
        result = compare_snapshots(before, after)
        self.assertEqual(result["overall"], "NO_DRIFT")

    def test_metadata_unavailable_is_unknown(self):
        before = snapshot()
        after = snapshot()
        after["repositories"][0]["repository_status"] = "unavailable"
        result = compare_snapshots(before, after)
        self.assertEqual(result["repositories"][0]["state"], "UNKNOWN")

    def test_only_allowlisted_get_endpoints_are_permitted(self):
        with self.assertRaisesRegex(MonitorError, "fixed nine-repository GET allowlist"):
            _request_json("/repos/TRTT-VOYAGE/someone-elses-repo")
        with self.assertRaisesRegex(MonitorError, "fixed nine-repository GET allowlist"):
            _request_json("/repos/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/contents")
    

    def test_live_collector_uses_only_get_for_the_nine_allowlisted_repositories(self):
        calls = []

        def fake_open(request, timeout):
            calls.append((request.get_method(), request.full_url, request.get_header("Authorization")))
            if request.full_url.endswith("/rulesets"):
                payload = []
            elif request.full_url.endswith("/branches/main"):
                payload = {
                    "name": "main",
                    "commit": {"sha": "c" * 40},
                    "protected": False,
                    "protection": {
                        "required_status_checks": {
                            "enforcement_level": "off",
                            "contexts": [],
                        }
                    },
                }
            else:
                full_name = request.full_url.removeprefix("https://api.github.com/repos/")
                payload = {
                    "full_name": full_name,
                    "visibility": "public",
                    "default_branch": "main",
                    "archived": False,
                }
            return Response(payload, request.full_url)

        observed = collect_live_snapshot(opener=fake_open)
        self.assertEqual(len(observed["repositories"]), 9)
        self.assertEqual(len(calls), 27)
        self.assertTrue(all(method == "GET" for method, _, _ in calls))
        self.assertTrue(all(auth is None for _, _, auth in calls))
        self.assertEqual(
            {item["repository_status"] for item in observed["repositories"]},
            {"observed"},
        )
        self.assertEqual(
            {item["rulesets"]["status"] for item in observed["repositories"]},
            {"observed"},
        )

    def test_request_is_get_only_and_token_is_never_in_url(self):
        calls = []
        def opener(request, timeout):
            calls.append(request)
            return Response({"ok": True}, "https://api.github.com/test")
        _request_json("/repos/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS", token="synthetic-secret", opener=opener)
        self.assertEqual(len(calls), 1)
        self.assertEqual(calls[0].get_method(), "GET")
        self.assertNotIn("synthetic-secret", calls[0].full_url)
        self.assertEqual(calls[0].get_header("Authorization"), "Bearer synthetic-secret")

    def test_unavailable_rulesets_status_is_explicitly_valid(self):
        data = snapshot()
        data["repositories"][7]["rulesets"] = {"status": "unavailable", "reason": "403", "items": []}
        validate_snapshot(data)
        self.assertEqual(data["repositories"][7]["rulesets"]["status"], "unavailable")


if __name__ == "__main__":
    unittest.main()
