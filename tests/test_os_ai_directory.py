import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIRECTORY = ROOT / "navigation" / "os-ai-directory.json"
MENU = ROOT / "navigation" / "os-ai-directory.html"
CATALOG = ROOT / "registry" / "godown-resource-module-catalog.json"

EXPECTED_ROOT_FOLDERS = {
    ".github", ".kings-trigger-probes", "Diamond King", "agent-bridge", "app",
    "apps", "assets", "benchmarks", "brain", "config", "content", "contracts",
    "control_plane", "core", "docs", "editorial", "examples", "integrations",
    "inventory", "memory", "migrations", "navigation", "platform", "products",
    "proposals", "registry", "saas_mvp", "schemas", "scripts", "src", "templates",
    "tests", "types", "wiki",
}

class OsAiDirectoryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.directory = json.loads(DIRECTORY.read_text(encoding="utf-8"))
        cls.catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
        cls.html = MENU.read_text(encoding="utf-8")
        cls.app = (ROOT / "app.js").read_text(encoding="utf-8")
        cls.readme = (ROOT / "README.md").read_text(encoding="utf-8")

    def test_all_top_level_folders_are_categorized_once(self):
        actual = [folder for category in self.directory["categories"] for folder in category["folders"]]
        self.assertEqual(set(actual), EXPECTED_ROOT_FOLDERS)
        self.assertEqual(len(actual), len(set(actual)))
        self.assertEqual(len(self.directory["categories"]), 8)

    def test_menu_links_to_each_category_folder(self):
        self.assertIn('a.href=BASE+(path.endsWith(".md")?"blob/main/":"tree/main/")+path;', self.html)
        self.assertIn('fetch("./os-ai-directory.json")', self.html)
        self.assertIn('fetch("../registry/godown-resource-module-catalog.json")', self.html)

    def test_all_thirty_resource_modules_are_rendered_from_catalog(self):
        self.assertEqual(len(self.catalog["candidates"]), 30)
        self.assertEqual(len({row["repository_id"] for row in self.catalog["candidates"]}), 30)
        self.assertIn("modules.forEach", self.html)
        self.assertIn("m.module_path", self.html)

    def test_menu_is_linked_from_live_os_navigation_and_readme(self):
        self.assertIn("./navigation/os-ai-directory.html", self.app)
        self.assertIn("navigation/os-ai-directory.html", self.readme)

    def test_module_governance_is_not_bypassed(self):
        self.assertTrue(all(row["decision"] == "HOLD" for row in self.catalog["candidates"]))
        self.assertTrue(all(row["transfer_status"] == "NOT_TRANSFERRED" for row in self.catalog["candidates"]))
        self.assertIn("does not grant permissions", self.html)

if __name__ == "__main__":
    unittest.main()
