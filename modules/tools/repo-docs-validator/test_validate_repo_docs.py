import tempfile
import unittest
from pathlib import Path

from validate_repo_docs import REQUIRED_RESOURCES, audit_repository


class RepositoryDocsAuditTests(unittest.TestCase):
    def make_repository(self, root: Path) -> None:
        for name in REQUIRED_RESOURCES:
            (root / name).write_text("placeholder\n", encoding="utf-8")
        links = "\n".join(f"- [{name}]({name})" for name in REQUIRED_RESOURCES)
        (root / "README.md").write_text("# Test repository\n\n" + links + "\n",
                                        encoding="utf-8")

    def test_complete_resources_and_links_pass(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            self.make_repository(root)
            result = audit_repository(root)
            self.assertTrue(result["ok"])
            self.assertEqual(result["missing_files"], [])
            self.assertEqual(result["missing_readme_links"], [])

    def test_missing_resource_is_reported(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            self.make_repository(root)
            (root / "SECURITY.md").unlink()
            result = audit_repository(root)
            self.assertFalse(result["ok"])
            self.assertIn("SECURITY.md", result["missing_files"])

    def test_unlinked_resource_is_reported(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            self.make_repository(root)
            readme = root / "README.md"
            readme.write_text(readme.read_text().replace(
                "- [FORKING.md](FORKING.md)\n", ""), encoding="utf-8")
            result = audit_repository(root)
            self.assertFalse(result["ok"])
            self.assertIn("FORKING.md", result["missing_readme_links"])


if __name__ == "__main__":
    unittest.main()
