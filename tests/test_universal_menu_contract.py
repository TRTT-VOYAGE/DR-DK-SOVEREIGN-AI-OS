import json
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
CATALOG = ROOT / "navigation" / "menu-catalog.json"
SCRIPT = ROOT / "navigation" / "dr-dk-universal-menu.js"

class UniversalMenuContractTests(unittest.TestCase):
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

    def test_no_duplicate_urls(self):
        data = json.loads(CATALOG.read_text(encoding="utf-8"))
        urls = [item["url"] for group in data["groups"] for item in group["items"]]
        self.assertEqual(len(urls), len(set(urls)))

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
