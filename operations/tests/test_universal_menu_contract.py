import json
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
CATALOG = ROOT / "governance" / "navigation" / "menu-catalog.json"
SCRIPT = ROOT / "governance" / "navigation" / "dr-dk-universal-menu.js"

class UniversalMenuContractTests(unittest.TestCase):
    """Guard the shared navigation catalogue and renderer contract."""
    def test_catalogue_has_six_required_groups(self):
        data = json.loads(CATALOG.read_text(encoding="utf-8"))
        self.assertEqual(
            [g["id"] for g in data["groups"]],
            ["explore", "travel", "tools", "news", "os", "community"],
        )

    def test_all_destinations_are_https(self):
        data = json.loads(CATALOG.read_text(encoding="utf-8"))
        for group in data["groups"]:
            for item in group["items"]:
                self.assertTrue(item["url"].startswith("https://"), item["url"])

    def test_group_ids_are_unique(self):
        data = json.loads(CATALOG.read_text(encoding="utf-8"))
        ids = [group["id"] for group in data["groups"]]
        self.assertEqual(len(ids), len(set(ids)))

    def test_menu_uses_text_apis_and_accessible_controls(self):
        script = SCRIPT.read_text(encoding="utf-8")
        self.assertIn("textContent", script)
        self.assertIn('setAttribute("aria-expanded"', script)
        self.assertIn("prefers-reduced-motion", script)
        self.assertNotIn("innerHTML", script)

    def test_menu_has_safe_catalogue_fallback(self):
        script = SCRIPT.read_text(encoding="utf-8")
        self.assertIn("const fallback =", script)
        self.assertIn("validCatalog", script)
        self.assertIn("credentials: \"omit\"", script)

if __name__ == "__main__":
    unittest.main()
