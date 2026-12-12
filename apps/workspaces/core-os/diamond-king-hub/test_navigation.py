import json
import unittest
from pathlib import Path

ROOT = Path(__file__).parent
CATALOG = ROOT / "products.json"

class NavigationCatalogTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(CATALOG.read_text(encoding="utf-8"))
        cls.products = cls.data["products"]

    def test_nine_unique_destinations(self):
        self.assertEqual(len(self.products), 9)
        self.assertEqual(len({p["id"] for p in self.products}), 9)

    def test_bilingual_names_and_descriptions(self):
        for product in self.products:
            self.assertTrue(product["name"]["en"])
            self.assertTrue(product["name"]["bn"])
            self.assertTrue(product["description"]["en"])
            self.assertTrue(product["description"]["bn"])

    def test_private_destinations_do_not_expose_urls(self):
        for product_id in ("ideas-godown", "private-vault"):
            product = next(p for p in self.products if p["id"] == product_id)
            self.assertNotIn("href", product)

    def test_only_expected_public_destinations_are_linked(self):
        linked = {p["id"] for p in self.products if p.get("href")}
        self.assertEqual(linked, {"sovereign-ai-os", "command-center", "learning-journey", "news-blog", "voyage"})

    def test_each_destination_has_original_svg_art(self):
        for product in self.products:
            self.assertTrue(product["image"].endswith(".svg"))
            image_path = ROOT.parent.parent / product["image"].replace("../../", "")
            self.assertTrue(image_path.is_file(), product["id"])

    def test_no_fake_one_click_claim(self):
        readme = (ROOT / "README.md").read_text(encoding="utf-8").lower()
        self.assertIn("roadmap", readme)
        self.assertIn("a fork alone cannot grant access", readme)

if __name__ == "__main__":
    unittest.main()
