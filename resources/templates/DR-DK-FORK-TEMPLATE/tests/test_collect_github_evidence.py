"""Offline tests for GitHub activity evidence collection."""
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "collect_github_evidence.py"
SPEC = importlib.util.spec_from_file_location("collect_github_evidence", SCRIPT)
COLLECTOR = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(COLLECTOR)

class CollectorTests(unittest.TestCase):
    def commit(self, sha, url, message="Add feature"):
        return {
            "sha": sha,
            "html_url": url,
            "commit": {
                "message": message,
                "author": {"date": "2026-12-04T10:00:00Z"},
            },
        }

    def test_imports_only_metadata_and_deduplicates(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "daily.json"
            path.write_text('{"items": []}', encoding="utf-8")
            payload = [self.commit("abcdef1234567890", "https://github.com/acme/demo/commit/abcdef")]
            with patch.object(COLLECTOR, "fetch_commits", return_value=payload):
                self.assertEqual(COLLECTOR.collect("acme/demo", "", path), 1)
            with patch.object(COLLECTOR, "fetch_commits", return_value=payload):
                self.assertEqual(COLLECTOR.collect("acme/demo", "", path), 0)
            item = json.loads(path.read_text(encoding="utf-8"))["items"][0]
            self.assertEqual(item["verification_status"], "github_api_metadata")
            self.assertEqual(item["source_type"], "github_api")
            self.assertIn("abcdef123456", item["claims"][0])

    def test_preserves_existing_owner_evidence(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "daily.json"
            owner_item = {"title": "Owner record", "source_url": "https://example.com/owner"}
            path.write_text(json.dumps({"items": [owner_item]}), encoding="utf-8")
            with patch.object(COLLECTOR, "fetch_commits", return_value=[]):
                self.assertEqual(COLLECTOR.collect("acme/demo", "", path), 0)
            self.assertEqual(json.loads(path.read_text(encoding="utf-8"))["items"], [owner_item])

if __name__ == "__main__":
    unittest.main()
