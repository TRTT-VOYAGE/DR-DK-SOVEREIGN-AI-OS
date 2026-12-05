import hashlib
import json
import tempfile
import unittest
from pathlib import Path

from scripts.export_blogger_draft_handoff import HandoffError, export_handoff, validate_package


class BloggerDraftHandoffTests(unittest.TestCase):
    def make_package(self, root: Path) -> Path:
        package = root / "sample-brief"
        package.mkdir()
        article = b"# Sample brief\n\nReview-only body.\n"
        evidence = {
            "schema_version": "1.0",
            "content_id": "sample-brief",
            "status": "draft",
            "human_review_required": True,
            "sources": [],
            "claims": [],
            "network_requests_performed": 0,
            "publication_performed": False
        }
        evidence_bytes = (json.dumps(evidence, indent=2) + "\n").encode()
        manifest = {
            "schema_version": "1.0",
            "content_id": "sample-brief",
            "title": "Sample brief",
            "slug": "sample-brief",
            "status": "draft",
            "human_review_required": True,
            "publication_performed": False,
            "files": {
                "article.md": {"sha256": hashlib.sha256(article).hexdigest(), "bytes": len(article)},
                "evidence-manifest.json": {"sha256": hashlib.sha256(evidence_bytes).hexdigest(), "bytes": len(evidence_bytes)}
            }
        }
        (package / "article.md").write_bytes(article)
        (package / "evidence-manifest.json").write_bytes(evidence_bytes)
        (package / "package-manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        return package

    def test_valid_package_exports_draft_only_request(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            package = self.make_package(root)
            result = export_handoff(package, root / "out")
            self.assertEqual(result["status"], "draft_handoff_ready")
            request = json.loads((root / "out/sample-brief/blogger-draft-request.json").read_text())
            self.assertEqual(request["operation"], "create_draft")
            self.assertTrue(request["isDraft"])
            self.assertEqual(request["publication_status"], "draft")
            self.assertTrue(request["human_review_required"])
            self.assertFalse(request["publication_performed"])
            self.assertEqual(request["live_blogger_status"], "NOT_TESTED")
            self.assertNotIn("blog_id", request)
            self.assertNotIn("client_secret", json.dumps(request).lower())
            self.assertNotIn("refresh_token", json.dumps(request).lower())

    def test_article_checksum_mismatch_is_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            package = self.make_package(root)
            (package / "article.md").write_text("# Changed\n", encoding="utf-8")
            with self.assertRaisesRegex(HandoffError, "SHA-256 mismatch"):
                validate_package(package)

    def test_live_package_is_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            package = self.make_package(root)
            path = package / "package-manifest.json"
            data = json.loads(path.read_text())
            data["status"] = "live"
            path.write_text(json.dumps(data), encoding="utf-8")
            with self.assertRaisesRegex(HandoffError, "only draft packages"):
                validate_package(package)

    def test_human_review_cannot_be_disabled(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            package = self.make_package(root)
            path = package / "package-manifest.json"
            data = json.loads(path.read_text())
            data["human_review_required"] = False
            path.write_text(json.dumps(data), encoding="utf-8")
            with self.assertRaisesRegex(HandoffError, "human review"):
                validate_package(package)

    def test_duplicate_json_keys_are_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            package = self.make_package(root)
            (package / "evidence-manifest.json").write_text('{"schema_version":"1.0","schema_version":"1.0"}', encoding="utf-8")
            with self.assertRaisesRegex(HandoffError, "duplicate JSON key"):
                validate_package(package)

    def test_title_heading_mismatch_is_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            package = self.make_package(root)
            (package / "article.md").write_text("# Wrong title\n", encoding="utf-8")
            manifest_path = package / "package-manifest.json"
            data = json.loads(manifest_path.read_text())
            raw = (package / "article.md").read_bytes()
            data["files"]["article.md"] = {"sha256": hashlib.sha256(raw).hexdigest(), "bytes": len(raw)}
            manifest_path.write_text(json.dumps(data), encoding="utf-8")
            with self.assertRaisesRegex(HandoffError, "heading must exactly match"):
                validate_package(package)

    def test_existing_handoff_is_never_overwritten(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            package = self.make_package(root)
            output = root / "out"
            export_handoff(package, output)
            with self.assertRaisesRegex(HandoffError, "refusing to overwrite"):
                export_handoff(package, output)

    def test_invalid_blog_alias_is_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            package = self.make_package(root)
            with self.assertRaisesRegex(HandoffError, "non-secret lowercase identifier"):
                export_handoff(package, root / "out", "123-secret-blog-id")


if __name__ == "__main__":
    unittest.main()
