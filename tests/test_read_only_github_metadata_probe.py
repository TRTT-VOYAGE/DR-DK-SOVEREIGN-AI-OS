import json
import unittest
from unittest.mock import patch

from scripts.read_only_github_metadata_probe import (
    BRANCH_PATH,
    FULL_NAME,
    REPOSITORY_ID,
    REPOSITORY_PATH,
    PolicyError,
    _fetch_json,
    _validate_branch,
    _validate_repository,
    run_probe,
)


def repository_payload():
    return {
        "id": REPOSITORY_ID,
        "full_name": FULL_NAME,
        "private": False,
        "visibility": "public",
        "default_branch": "main",
        "archived": False,
        "description": "extra API field is intentionally discarded",
    }


def branch_payload():
    return {"name": "main", "commit": {"sha": "a" * 40}, "protected": True}


class Response:
    def __init__(self, payload, url="https://api.github.com/"):
        self.payload = json.dumps(payload).encode()
        self.url = url

    def __enter__(self):
        return self

    def __exit__(self, *_):
        return False

    def geturl(self):
        return self.url

    def read(self, _limit):
        return self.payload


class ReadOnlyMetadataProbeTests(unittest.TestCase):
    def test_valid_repository_metadata_is_reduced_to_allowlisted_fields(self):
        result = _validate_repository(repository_payload())
        self.assertEqual(set(result), {
            "id", "full_name", "private", "visibility", "default_branch", "archived"
        })
        self.assertNotIn("description", result)

    def test_wrong_repository_id_is_rejected(self):
        payload = repository_payload()
        payload["id"] = 7
        with self.assertRaisesRegex(PolicyError, "ID mismatch"):
            _validate_repository(payload)

    def test_wrong_canonical_name_is_rejected(self):
        payload = repository_payload()
        payload["full_name"] = "someone/else"
        with self.assertRaisesRegex(PolicyError, "canonical"):
            _validate_repository(payload)

    def test_private_repository_is_rejected(self):
        payload = repository_payload()
        payload["private"] = True
        payload["visibility"] = "private"
        with self.assertRaisesRegex(PolicyError, "private"):
            _validate_repository(payload)

    def test_non_main_branch_is_rejected(self):
        with self.assertRaisesRegex(PolicyError, "main branch"):
            _validate_branch({"name": "develop", "commit": {"sha": "a" * 40}})

    def test_non_get_method_is_rejected_before_network(self):
        with self.assertRaisesRegex(PolicyError, "only GET"):
            _fetch_json(REPOSITORY_PATH, method="POST")

    def test_unknown_or_contents_path_is_rejected_before_network(self):
        for path in ("/repos/other/repo", REPOSITORY_PATH + "/contents"):
            with self.subTest(path=path), self.assertRaisesRegex(PolicyError, "not allowlisted"):
                _fetch_json(path)

    def test_authorization_header_is_rejected(self):
        with self.assertRaisesRegex(PolicyError, "credentials are forbidden"):
            _fetch_json(REPOSITORY_PATH, headers={"Authorization": "Bearer synthetic-test-value"})

    def test_redirect_is_rejected(self):
        with self.assertRaises(PolicyError):
            _fetch_json(REPOSITORY_PATH, opener=lambda *_args, **_kwargs: Response(
                repository_payload(), "https://example.invalid/redirect"
            ))

    def test_live_probe_uses_exactly_two_get_requests(self):
        calls = []

        def fake_open(request, timeout):
            calls.append((request.get_method(), request.full_url, timeout, dict(request.header_items())))
            payload = repository_payload() if request.full_url.endswith(REPOSITORY) else branch_payload()
            return Response(payload, request.full_url)

        snapshot = run_probe(opener=fake_open)
        self.assertEqual(len(calls), 2)
        self.assertTrue(all(call[0] == "GET" for call in calls))
        self.assertTrue(all("Authorization" not in call[3] for call in calls))
        self.assertEqual(snapshot.branch["name"], "main")

    def test_live_probe_rejects_wrong_branch_payload(self):
        def fake_open(request, timeout):
            payload = repository_payload() if request.full_url.endswith(REPOSITORY) else {
                "name": "develop", "commit": {"sha": "b" * 40}
            }
            return Response(payload, request.full_url)

        with self.assertRaisesRegex(PolicyError, "main branch"):
            run_probe(opener=fake_open)


if __name__ == "__main__":
    unittest.main()
