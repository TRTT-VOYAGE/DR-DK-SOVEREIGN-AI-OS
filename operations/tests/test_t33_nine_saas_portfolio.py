import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REGISTRY = ROOT / "governance" / "registry" / "t33-nine-saas-portfolio.json"


class T33PortfolioContracts(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(REGISTRY.read_text(encoding="utf-8"))

    def test_exactly_nine_owner_alias_slots(self):
        rows = self.data["repositories"]
        self.assertEqual(len(rows), 9)
        self.assertEqual([row["number"] for row in rows], list(range(1, 10)))
        self.assertEqual(len({row["owner_alias"] for row in rows}), 9)

    def test_eight_live_repositories_and_one_unresolved_alias(self):
        rows = self.data["repositories"]
        self.assertEqual(sum(row["verified"] is True for row in rows), 8)
        unresolved = [row for row in rows if row["verified"] is False]
        self.assertEqual(len(unresolved), 1)
        self.assertIsNone(unresolved[0]["repository"])
        self.assertEqual(unresolved[0]["current_stage"], "UNRESOLVED — NO PRODUCT ASSIGNED")

    def test_no_product_claimed_as_finished_saas(self):
        self.assertEqual(self.data["portfolio_status"], "DISCOVERY_AND_PRODUCT_DEFINITION")
        for row in self.data["repositories"]:
            if row["verified"]:
                self.assertNotEqual(row["current_stage"], "SAAS_READY")
                self.assertNotEqual(row["current_stage"], "LIVE_SAAS")

    def test_private_vault_visibility_mismatch_is_preserved(self):
        vault = next(row for row in self.data["repositories"] if row["number"] == 8)
        self.assertEqual(vault["visibility"], "public")
        self.assertIn("VISIBILITY MISMATCH", vault["current_stage"])

    def test_godown_remains_private_and_no_license_claim(self):
        godown = next(row for row in self.data["repositories"] if row["number"] == 7)
        self.assertEqual(godown["visibility"], "private")
        self.assertIn("No root LICENSE", godown["license_evidence"])


if __name__ == "__main__":
    unittest.main()
