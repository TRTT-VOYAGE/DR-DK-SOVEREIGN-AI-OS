import unittest
from pathlib import Path
from operations.scripts.godown_resource_router import load_registry, route_task

class GodownResourceRouterTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.registry = load_registry()

    def test_exactly_thirty_unique_resources_are_registered(self):
        rows = self.registry["resources"]
        self.assertEqual(len(rows), 30)
        self.assertEqual(len({r["repository_id"] for r in rows}), 30)

    def test_all_candidates_remain_non_executable(self):
        self.assertEqual(self.registry["summary"]["runtime_integrations_enabled"], 0)
        for row in self.registry["resources"]:
            self.assertEqual(row["decision"], "HOLD")
            self.assertFalse(row["runtime_enabled"])
            self.assertFalse(row["execution_allowed"])
            self.assertFalse(row["source_code_transferred"])

    def test_language_is_never_guessed(self):
        known = {"dr-dk-sovereign-ai-os": "HTML", "command-center": "HTML",
                 "private-vault": "Python", "publishing-website": "HTML",
                 "dr-dk-saas-new": "HTML"}
        for row in self.registry["resources"]:
            expected = known.get(row["module_slug"], "NOT_VERIFIED")
            self.assertEqual(row["primary_language"], expected)
            self.assertTrue(row["language_evidence"])

    def test_web_crawling_routes_to_firecrawl_as_a_candidate(self):
        result = route_task("web crawling website scraping retrieval", registry=self.registry)
        self.assertTrue(result["matches"])
        self.assertEqual(result["matches"][0]["repository"], "TRTT-VOYAGE/firecrawl")
        self.assertFalse(result["matches"][0]["execution_allowed"])

    def test_browser_automation_routes_to_agent_browser(self):
        result = route_task("browser automation web navigation", registry=self.registry)
        self.assertEqual(result["matches"][0]["repository"], "TRTT-VOYAGE/agent-browser")
        self.assertFalse(result["execution_allowed"])

    def test_social_content_duplicate_is_not_activated(self):
        row = next(r for r in self.registry["resources"] if r["module_slug"] == "instagram-agent-skill")
        self.assertEqual(row["duplicate_status"], "DUPLICATE_EXISTS")
        self.assertFalse(row["runtime_enabled"])

    def test_invalid_task_is_rejected(self):
        with self.assertRaises(ValueError):
            route_task("   ", registry=self.registry)

if __name__ == "__main__":
    unittest.main()
