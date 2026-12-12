import tempfile
import unittest
from pathlib import Path

from scripts.validate_app_workspace_layout import EXPECTED_DOMAINS, validate_layout


class AppWorkspaceLayoutTests(unittest.TestCase):
    def test_current_repository_uses_exactly_six_domains(self):
        root = Path(__file__).resolve().parents[2]
        self.assertEqual(validate_layout(root), [])

    def test_rejects_loose_app_source_at_apps_root(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            (root / "apps/workspaces").mkdir(parents=True)
            (root / "apps/README.md").write_text("# Apps\n", encoding="utf-8")
            (root / "apps/workspaces/README.md").write_text("# Workspaces\n", encoding="utf-8")
            for domain in EXPECTED_DOMAINS:
                folder = root / "apps/workspaces" / domain
                folder.mkdir()
                (folder / "README.md").write_text("# Domain\n", encoding="utf-8")
                product = folder / "sample-app"
                product.mkdir()
                (product / "index.html").write_text("<!doctype html>", encoding="utf-8")
            (root / "apps/loose-app.html").write_text("<!doctype html>", encoding="utf-8")
            errors = validate_layout(root)
            self.assertTrue(any("apps/ must contain only" in error for error in errors))

    def test_rejects_loose_source_at_domain_root(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            app = root / "apps"
            workspaces = app / "workspaces"
            app.mkdir()
            (app / "README.md").write_text("# Apps\n", encoding="utf-8")
            (workspaces / "README.md").parent.mkdir(parents=True)
            (workspaces / "README.md").write_text("# Workspaces\n", encoding="utf-8")
            for domain in EXPECTED_DOMAINS:
                folder = workspaces / domain
                folder.mkdir()
                (folder / "README.md").write_text("# Domain\n", encoding="utf-8")
                product = folder / "sample-app"
                product.mkdir()
                (product / "index.html").write_text("<!doctype html>", encoding="utf-8")
            (workspaces / "core-os" / "stray.html").write_text("<!doctype html>", encoding="utf-8")
            errors = validate_layout(root)
            self.assertTrue(any("loose app files in core-os/" in error for error in errors))


if __name__ == "__main__":
    unittest.main()
