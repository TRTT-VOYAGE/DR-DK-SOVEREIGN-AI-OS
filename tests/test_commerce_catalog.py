import tempfile
import unittest
from pathlib import Path
from scripts.commerce_catalog import CatalogError, render_product, validate_catalog, validate_product

BASE = {
    "product_id": "sample-digital-guide",
    "title": "Sample Digital Guide",
    "summary": "A practical guide description with enough detail for a customer to understand its value.",
    "product_type": "digital_download",
    "status": "approved",
    "destination_url": "https://example.com/product",
    "last_verified": "2026-11-28T12:00:00Z",
    "affiliate": False
}


class CommerceCatalogTests(unittest.TestCase):
    def test_valid_catalog(self):
        self.assertEqual(len(validate_catalog({"catalog_version": 1, "products": [BASE]})), 1)

    def test_duplicate_ids_rejected(self):
        with self.assertRaises(CatalogError):
            validate_catalog({"catalog_version": 1, "products": [BASE, BASE]})

    def test_non_https_destination_rejected(self):
        with self.assertRaises(CatalogError):
            validate_product({**BASE, "destination_url": "http://example.com"})

    def test_affiliate_requires_disclosure(self):
        with self.assertRaises(CatalogError):
            validate_product({**BASE, "affiliate": True, "product_type": "affiliate_offer"})

    def test_price_requires_timestamp_and_currency(self):
        with self.assertRaises(CatalogError):
            validate_product({**BASE, "price": 12.5})

    def test_html_escapes_untrusted_text(self):
        rendered = render_product({**BASE, "title": "<script>alert(1)</script>"})
        self.assertNotIn("<script>", rendered)
        self.assertIn("&lt;script&gt;", rendered)

    def test_only_approved_products_render(self):
        catalog = {"catalog_version": 1, "products": [BASE, {**BASE, "product_id": "draft-item", "status": "draft"}]}
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp)
            for item in validate_catalog(catalog):
                if item["status"] == "approved":
                    target = out / (item["product_id"] + ".html")
                    target.write_text(render_product(item), encoding="utf-8")
            self.assertTrue((out / "sample-digital-guide.html").exists())
            self.assertFalse((out / "draft-item.html").exists())


if __name__ == "__main__":
    unittest.main()
