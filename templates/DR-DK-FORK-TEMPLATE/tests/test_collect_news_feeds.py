"""Offline regression tests for the owner-authorized RSS/Atom collector."""
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import xml.etree.ElementTree as ET

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "collect_news_feeds.py"
SPEC = importlib.util.spec_from_file_location("collect_news_feeds", SCRIPT)
COLLECTOR = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(COLLECTOR)

RSS = """<rss version="2.0"><channel><item><title>Route update</title><link>https://publisher.example/story-1</link><description>Operator announced a route update.</description><pubDate>Fri, 04 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>"""
ATOM = """<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Travel notice</title><link href="https://publisher.example/travel-1"/><summary>Notice text</summary><updated>2026-12-04T10:00:00Z</updated></entry></feed>"""

class FeedCollectorTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.feeds = self.root / "feeds.json"
        self.manifest = self.root / "daily.json"
    def tearDown(self):
        self.temp.cleanup()
    def feed(self, category="travel_news", permission="owner_confirmed", url="https://publisher.example/rss"):
        return {"publisher":"Publisher","category":category,"feed_url":url,
                "terms_url":"https://publisher.example/terms","permission_status":permission}
    def test_parses_rss_and_atom_dates_and_links(self):
        rss = COLLECTOR.normalize_entry(COLLECTOR.feed_entries(ET.fromstring(RSS))[0], self.feed(), "2026-12-04")
        atom = COLLECTOR.normalize_entry(COLLECTOR.feed_entries(ET.fromstring(ATOM))[0], self.feed(), "2026-12-04")
        self.assertEqual(rss["source_url"], "https://publisher.example/story-1")
        self.assertEqual(rss["published_at"], "2026-12-04")
        self.assertEqual(atom["source_url"], "https://publisher.example/travel-1")
        self.assertEqual(atom["verification_status"], "rss_feed_metadata")
    def test_skips_feed_without_owner_permission(self):
        self.feeds.write_text(json.dumps({"feeds":[self.feed(permission="not_confirmed")]}), encoding="utf-8")
        self.manifest.write_text('{"items":[]}', encoding="utf-8")
        with patch.object(COLLECTOR, "fetch_feed") as fetch:
            self.assertEqual(COLLECTOR.collect(self.feeds, self.manifest), 0)
            fetch.assert_not_called()
    def test_imports_and_deduplicates_authorized_feed_items(self):
        self.feeds.write_text(json.dumps({"feeds":[self.feed()]}), encoding="utf-8")
        self.manifest.write_text('{"items":[]}', encoding="utf-8")
        with patch.object(COLLECTOR, "fetch_feed", return_value=ET.fromstring(RSS)):
            self.assertEqual(COLLECTOR.collect(self.feeds, self.manifest), 1)
        with patch.object(COLLECTOR, "fetch_feed", return_value=ET.fromstring(RSS)):
            self.assertEqual(COLLECTOR.collect(self.feeds, self.manifest), 0)
        record=json.loads(self.manifest.read_text(encoding="utf-8"))["items"][0]
        self.assertEqual(record["category"], "travel_news")
        self.assertEqual(record["verification_status"], "rss_feed_metadata")
    def test_rejects_non_https_or_oversized_feed_configuration(self):
        self.feeds.write_text(json.dumps({"feeds":[self.feed(url="http://publisher.example/rss")]}), encoding="utf-8")
        self.manifest.write_text('{"items":[]}', encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "HTTPS"):
            COLLECTOR.collect(self.feeds, self.manifest)
    def test_rejects_feed_without_publisher(self):
        feed=self.feed()
        feed["publisher"]=""
        self.feeds.write_text(json.dumps({"feeds":[feed]}), encoding="utf-8")
        self.manifest.write_text('{"items":[]}', encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "publisher"):
            COLLECTOR.collect(self.feeds, self.manifest)

if __name__ == "__main__":
    unittest.main()
