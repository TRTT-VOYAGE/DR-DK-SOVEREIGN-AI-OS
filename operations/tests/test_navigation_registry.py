import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REGISTRY_PATH = ROOT / "governance" / "platform" / "navigation" / "owned-properties.registry.json"
CATALOG_PATH = ROOT / "apps" / "workspaces" / "core-os" / "diamond-king-hub" / "products.json"


class NavigationRegistryIntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.registry = json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))
        cls.catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
        cls.destinations = cls.registry["verified_destinations"]
        cls.products = cls.catalog["products"]

    def test_registry_schema_and_destination_ids_are_valid(self):
        self.assertEqual(self.registry["schema_version"], 1)
        ids = [item["id"] for item in self.destinations]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertTrue(all(ids))

    def test_registry_urls_are_https_and_unique(self):
        urls = [item["url"] for item in self.destinations]
        self.assertTrue(all(url.startswith("https://") for url in urls))
        self.assertEqual(len(urls), len(set(urls)))

    def test_every_public_hub_card_link_is_registered(self):
        registered_urls = {item["url"] for item in self.destinations}
        for product in self.products:
            if product.get("href"):
                with self.subTest(product=product["id"]):
                    self.assertIn(product["href"], registered_urls)

    def test_private_cards_never_publish_routes(self):
        for product_id in ("ideas-godown", "private-vault"):
            product = next(item for item in self.products if item["id"] == product_id)
            self.assertNotIn("href", product)

    def test_registry_does_not_contain_private_workspace_routes(self):
        private_ids = {"ideas-godown", "private-vault"}
        registered_ids = {item["id"] for item in self.destinations}
        self.assertTrue(private_ids.isdisjoint(registered_ids))

    def test_unverified_platform_destinations_remain_empty(self):
        pending = self.registry["pending_owner_urls"]
        for key in ("blogger_blog", "facebook_page", "instagram", "linkedin",
                    "youtube", "x_or_twitter"):
            self.assertIsNone(pending[key], f"{key} must remain unset until verified")
        self.assertEqual(pending["other_social_profiles"], [])
        self.assertEqual(pending["vercel_production_pages"], [])
        self.assertEqual(pending["cloudflare_pages_or_custom_domains"], [])


if __name__ == "__main__":
    unittest.main()
