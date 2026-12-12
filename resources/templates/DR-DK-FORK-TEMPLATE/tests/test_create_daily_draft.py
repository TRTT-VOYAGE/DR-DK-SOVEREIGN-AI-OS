"""Regression tests for the DR-DK daily editorial draft generator."""
import contextlib
import importlib.util
import io
import json
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "create_daily_draft.py"
SPEC = importlib.util.spec_from_file_location("create_daily_draft", SCRIPT)
GENERATOR = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(GENERATOR)

class DailyDraftTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.manifest = self.root / "editorial/evidence/daily.json"
        self.manifest.parent.mkdir(parents=True)
        self.output = self.root / "editorial/drafts"
    def tearDown(self):
        self.temp.cleanup()
    def write_manifest(self, item):
        self.manifest.write_text(json.dumps({"items": [item]}), encoding="utf-8")
    def valid_item(self):
        return {
            "title": "Official route update",
            "source_url": "https://example.com/announcement",
            "source_type": "primary",
            "published_at": "2026-12-04",
            "checked_at": "2026-12-04",
            "claims": ["The operator announced a route update."],
            "verification_status": "primary_source_checked",
            "corroborating_urls": [],
        }
    def run_generator(self):
        with contextlib.redirect_stdout(io.StringIO()):
            GENERATOR.main(self.manifest, self.root)
    def draft(self):
        return next(self.output.glob("*.md"))
    def test_creates_six_streams_and_separate_tool_brief(self):
        self.run_generator()
        content = self.draft().read_text(encoding="utf-8")
        for heading in ["Curated general news", "Travel news", "GitHub news", "Travel diary",
                        "Diamond King AI / build journal", "Diamond Raja owner diary", "Daily free tool"]:
            with self.subTest(heading=heading):
                self.assertIn(f"## {heading}", content)
        self.assertEqual(content.count("<!-- stream:"), 7)
    def test_blank_manifest_is_not_presented_as_news(self):
        self.write_manifest({"unused": "invalid shape"}) if False else None
        self.manifest.write_text('{"items": []}', encoding="utf-8")
        self.run_generator()
        content = self.draft().read_text(encoding="utf-8")
        self.assertIn("NO VERIFIED EVIDENCE PROVIDED", content)
        self.assertIn("NOT FACT-CHECKED — NOT APPROVED — NOT PUBLISHED", content)
        self.assertEqual(content.count("WAITING FOR OWNER"), 7)
    def test_valid_evidence_is_included_with_limits(self):
        self.write_manifest(self.valid_item())
        self.run_generator()
        content = self.draft().read_text(encoding="utf-8")
        self.assertIn("Official route update", content)
        self.assertIn("Metadata validation: PASS", content)
        self.assertIn("Independent source review: NOT PERFORMED BY WORKFLOW", content)
        self.assertIn("WAITING FOR OWNER", content)
    def test_rejects_non_https_source(self):
        item = self.valid_item()
        item["source_url"] = "http://example.com/news"
        self.write_manifest(item)
        with self.assertRaisesRegex(ValueError, "absolute HTTPS"):
            GENERATOR.load_evidence(self.manifest)
    def test_two_source_label_requires_corroborating_url(self):
        item = self.valid_item()
        item["verification_status"] = "two_source_correlated"
        self.write_manifest(item)
        with self.assertRaisesRegex(ValueError, "requires at least one"):
            GENERATOR.load_evidence(self.manifest)
    def test_rejects_missing_claims_and_bad_dates(self):
        item = self.valid_item()
        item["claims"] = []
        self.write_manifest(item)
        with self.assertRaisesRegex(ValueError, "claims must be"):
            GENERATOR.load_evidence(self.manifest)
        item = self.valid_item()
        item["published_at"] = "yesterday"
        self.write_manifest(item)
        with self.assertRaisesRegex(ValueError, "ISO"):
            GENERATOR.load_evidence(self.manifest)
    def test_existing_daily_draft_is_never_overwritten(self):
        self.manifest.write_text('{"items": []}', encoding="utf-8")
        self.output.mkdir(parents=True)
        from datetime import datetime, timezone
        existing = self.output / f"{datetime.now(timezone.utc).date().isoformat()}.md"
        existing.write_text("owner edits must be preserved\n", encoding="utf-8")
        self.run_generator()
        self.assertEqual(existing.read_text(encoding="utf-8"), "owner edits must be preserved\n")

if __name__ == "__main__":
    unittest.main()
