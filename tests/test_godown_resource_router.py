import json
import unittest

from scripts.godown_resource_router import (
    MODULE_CATALOG,
    USAGE_MAP,
    route_resources,
    validate_usage_map,
)


class GodownResourceRouterTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.usage = json.loads(USAGE_MAP.read_text(encoding="utf-8"))
        cls.catalog = json.loads(MODULE_CATALOG.read_text(encoding="utf-8"))

    def test_usage_map_covers_exactly_the_30_catalog_resources(self):
        self.assertEqual(validate_usage_map(self.usage, self.catalog), [])
        self.assertEqual(len(self.usage["resources"]), 30)

    def test_every_source_is_sha_pinned_and_execution_remains_held(self):
        for item in self.usage["resources"]:
            self.assertRegex(item["sha"], r"^[0-9a-f]{40}$")
            self.assertEqual(item["execution_status"], "HOLD")
            self.assertFalse(item["owner_approval"])
            self.assertEqual(item["transfer_status"], "NOT_TRANSFERRED")

    def test_bangla_web_research_routes_to_research_resources(self):
        results = route_resources("ওয়েব রিসার্চ ও সাম্প্রতিক খবর", self.usage, 10)
        repos = {item["repository"] for item in results}
        self.assertIn("TRTT-VOYAGE/firecrawl", repos)
        self.assertIn("TRTT-VOYAGE/last30days-skill", repos)

    def test_video_request_routes_to_autoclip(self):
        results = route_resources("ভিডিও ক্লিপ এবং সাবটাইটেল", self.usage, 10)
        self.assertIn("TRTT-VOYAGE/autoclip", {item["repository"] for item in results})

    def test_security_request_routes_to_security_audit_skill(self):
        results = route_resources("security audit vulnerability", self.usage, 10)
        self.assertIn("TRTT-VOYAGE/security-audit-skill", {item["repository"] for item in results})

    def test_rights_blocked_resources_are_never_marked_executable(self):
        results = route_resources("Blogger template theme", self.usage, 10)
        premium = next(item for item in results if item["repository"] == "TRTT-VOYAGE/Premium-blogger-templates")
        self.assertEqual(premium["decision"], "REFERENCE_ONLY_BLOCKED")
        self.assertFalse(premium["execution_allowed"])

    def test_all_routes_explicitly_disable_execution(self):
        results = route_resources("agent automation", self.usage, 10)
        self.assertTrue(results)
        self.assertTrue(all(item["execution_allowed"] is False for item in results))
        self.assertTrue(all(item["execution_status"] == "HOLD" for item in results))

    def test_unknown_query_returns_no_match(self):
        self.assertEqual(route_resources("quantum submarine orchestra", self.usage), [])

    def test_invalid_limit_is_rejected(self):
        with self.assertRaises(ValueError):
            route_resources("research", self.usage, 0)


if __name__ == "__main__":
    unittest.main()
