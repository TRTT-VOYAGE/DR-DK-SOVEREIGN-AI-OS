import copy
import json
import unittest
from pathlib import Path

from scripts.validate_nine_repository_owner_map import DEFAULT_PATH, EXPECTED, validate


class NineRepositoryOwnerMapTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fixture = json.loads(DEFAULT_PATH.read_text(encoding="utf-8"))

    def test_exact_nine_live_owner_repositories_and_mean(self):
        data = self.fixture
        self.assertEqual(len(data["repositories"]), 9)
        self.assertEqual({row["repository"] for row in data["repositories"]}, EXPECTED)
        self.assertEqual(round(sum(row["readiness_percent"] for row in data["repositories"]) / 9, 1), 29.4)
        self.assertEqual(validate(data), [])

    def test_private_vault_public_visibility_is_flagged_not_hidden(self):
        data = self.fixture
        vault = next(row for row in data["repositories"] if row["repository"].endswith("PRIVATE-VAULT"))
        self.assertEqual(vault["visibility"], "public")
        self.assertIn("VISIBILITY_MISMATCH_PUBLIC_REPOSITORY_DESCRIBED_AS_PRIVATE_VAULT", vault["security_flags"])
        self.assertEqual(validate(data), [])

    def test_missing_repository_is_rejected(self):
        data = copy.deepcopy(self.fixture)
        data["repositories"].pop()
        self.assertTrue(any("expected exactly 9" in error for error in validate(data)))

    def test_duplicate_repository_id_is_rejected(self):
        data = copy.deepcopy(self.fixture)
        data["repositories"][1]["repository_id"] = data["repositories"][0]["repository_id"]
        self.assertTrue(any("repository IDs must be unique" in error for error in validate(data)))

    def test_readiness_score_out_of_range_is_rejected(self):
        data = copy.deepcopy(self.fixture)
        data["repositories"][0]["readiness_percent"] = 101
        self.assertTrue(any("readiness_percent" in error for error in validate(data)))

    def test_unflagged_private_vault_visibility_mismatch_is_rejected(self):
        data = copy.deepcopy(self.fixture)
        vault = next(row for row in data["repositories"] if row["repository"].endswith("PRIVATE-VAULT"))
        vault["security_flags"] = []
        self.assertTrue(any("visibility mismatch flag" in error for error in validate(data)))

    def test_changed_weighting_is_rejected(self):
        data = copy.deepcopy(self.fixture)
        data["readiness_rubric"]["live_operational_proof"] = 5
        self.assertTrue(any("rubric weights" in error for error in validate(data)))


if __name__ == "__main__":
    unittest.main()
