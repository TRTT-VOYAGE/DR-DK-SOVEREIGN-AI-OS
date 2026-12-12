"""Edge-case tests for the six-domain app workspace validator."""
import tempfile
import unittest
from pathlib import Path

from scripts.validate_app_workspace_layout import EXPECTED_DOMAINS, validate_layout


def make_valid_layout(root: Path) -> Path:
    """Create the smallest valid six-domain workspace tree."""
    app_root = root / "apps"
    workspaces = app_root / "workspaces"
    workspaces.mkdir(parents=True)
    (app_root / "README.md").write_text("# Apps\\n", encoding="utf-8")
    (workspaces / "README.md").write_text("# Workspaces\\n", encoding="utf-8")

    for domain in EXPECTED_DOMAINS:
        folder = workspaces / domain
        folder.mkdir()
        (folder / "README.md").write_text("# Domain\\n", encoding="utf-8")
        product = folder / "sample-app"
        product.mkdir()
        (product / "index.html").write_text("<!doctype html>\\n", encoding="utf-8")

    for relative in (
        "core-os/app-shell/index.html",
        "saas-mvp/ai-content-engine/index.html",
    ):
        entrypoint = workspaces / relative
        entrypoint.parent.mkdir(parents=True, exist_ok=True)
        entrypoint.write_text("<!doctype html>\\n", encoding="utf-8")
    return workspaces


class AppWorkspaceLayoutEdgeCaseTests(unittest.TestCase):
    def test_accepts_minimal_valid_six_domain_layout(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            make_valid_layout(root)
            self.assertEqual(validate_layout(root), [])

    def test_rejects_missing_domain_index(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            workspaces = make_valid_layout(root)
            (workspaces / "creator-media/README.md").unlink()
            errors = validate_layout(root)
            self.assertTrue(any("missing domain index" in error for error in errors))

    def test_rejects_empty_product_workspace(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            workspaces = make_valid_layout(root)
            product = workspaces / "developer-tools/sample-app"
            (product / "index.html").unlink()
            errors = validate_layout(root)
            self.assertTrue(any("empty product workspace" in error for error in errors))

    def test_rejects_unexpected_workspace_domain(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            workspaces = make_valid_layout(root)
            (workspaces / "miscellaneous").mkdir()
            errors = validate_layout(root)
            self.assertTrue(any("exactly six domain folders" in error for error in errors))


if __name__ == "__main__":
    unittest.main()
