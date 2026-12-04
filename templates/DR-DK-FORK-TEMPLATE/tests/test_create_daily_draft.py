"""Regression tests for the DR-DK daily editorial draft generator."""

import contextlib
import importlib.util
import io
import os
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "create_daily_draft.py"
SPEC = importlib.util.spec_from_file_location("create_daily_draft", SCRIPT)
GENERATOR = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(GENERATOR)


class DailyDraftTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.original_cwd = Path.cwd()
        os.chdir(self.temp_dir.name)

    def tearDown(self):
        os.chdir(self.original_cwd)
        self.temp_dir.cleanup()

    def draft_path(self):
        today = datetime.now(timezone.utc).date().isoformat()
        return Path("editorial/drafts") / f"{today}.md"

    def run_generator(self):
        with contextlib.redirect_stdout(io.StringIO()):
            GENERATOR.main()

    def test_creates_six_streams_and_separate_tool_brief(self):
        self.run_generator()
        draft = self.draft_path()
        self.assertTrue(draft.is_file())
        content = draft.read_text(encoding="utf-8")
        expected = [
            "Curated general news",
            "Travel news",
            "GitHub news",
            "Travel diary",
            "Diamond King AI / build journal",
            "Diamond Raja owner diary",
            "Daily free tool",
        ]
        for heading in expected:
            with self.subTest(heading=heading):
                self.assertIn(f"## {heading}", content)
        self.assertEqual(content.count("<!-- stream:"), 7)

    def test_draft_is_waiting_for_review_and_not_published(self):
        self.run_generator()
        content = self.draft_path().read_text(encoding="utf-8")
        self.assertIn("DRAFT — NOT FACT-CHECKED — NOT APPROVED — NOT PUBLISHED", content)
        self.assertEqual(content.count("WAITING FOR OWNER"), 7)
        self.assertIn("does not fetch or invent current news", content)
        self.assertIn("does not publish to Blogger", content)

    def test_existing_daily_draft_is_never_overwritten(self):
        draft = self.draft_path()
        draft.parent.mkdir(parents=True)
        draft.write_text("owner edits must be preserved\n", encoding="utf-8")
        self.run_generator()
        self.assertEqual(draft.read_text(encoding="utf-8"), "owner edits must be preserved\n")


if __name__ == "__main__":
    unittest.main()
