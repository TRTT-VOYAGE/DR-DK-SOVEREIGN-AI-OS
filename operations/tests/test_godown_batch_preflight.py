import copy
import json
import unittest

from scripts.validate_godown_batch_preflight import BATCH_PATH, validate_batch


class GodownBatchPreflightTests(unittest.TestCase):
    def setUp(self):
        self.batch = json.loads(BATCH_PATH.read_text(encoding="utf-8"))

    def test_live_batch_ledger_is_valid(self):
        self.assertEqual(validate_batch(self.batch), [])

    def test_all_ten_candidates_remain_hold_and_not_transferred(self):
        for candidate in self.batch["candidates"]:
            self.assertEqual(candidate["decision"], "HOLD")
            self.assertEqual(candidate["transfer_status"], "NOT_TRANSFERRED")
            self.assertFalse(candidate["owner_approval"])
            self.assertEqual(candidate["transfer_files"], [])

    def test_private_candidate_is_redacted_without_repository_identifiers(self):
        candidate = self.batch["candidates"][2]
        self.assertTrue(candidate["identity_redacted"])
        self.assertEqual(candidate["repository_identity"], "REDACTED_PRIVATE_SOURCE")
        for key in ("repository", "repository_id", "source_head_sha", "upstream", "evidence"):
            self.assertNotIn(key, candidate)
        self.assertNotIn("PRIVATE-VAULT", json.dumps(candidate).upper())

    def test_premature_transfer_is_rejected(self):
        data = copy.deepcopy(self.batch)
        data["candidates"][7]["decision"] = "APPROVED FOR IMPLEMENTATION"
        errors = validate_batch(data)
        self.assertTrue(any("must remain HOLD" in error for error in errors))

    def test_source_copy_or_transfer_claim_is_rejected(self):
        data = copy.deepcopy(self.batch)
        data["candidates"][5]["transfer_files"] = ["promoted/godown/template.xml"]
        errors = validate_batch(data)
        self.assertTrue(any("transfer_files must remain empty" in error for error in errors))

    def test_unpinned_or_divergent_fork_is_rejected(self):
        data = copy.deepcopy(self.batch)
        data["candidates"][6]["upstream"]["head_sha"] = None
        data["candidates"][6]["upstream"]["ahead_by"] = 1
        errors = validate_batch(data)
        self.assertTrue(any("upstream head SHA must be pinned" in error for error in errors))
        self.assertTrue(any("comparison counts are inconsistent" in error for error in errors))

    def test_batch_order_and_exact_size_are_enforced(self):
        data = copy.deepcopy(self.batch)
        data["candidates"][0], data["candidates"][1] = data["candidates"][1], data["candidates"][0]
        errors = validate_batch(data)
        self.assertTrue(any("candidate_id" in error or "canonical batch order" in error for error in errors))
        data["candidates"].pop()
        self.assertTrue(any("exactly ten" in error for error in validate_batch(data)))


if __name__ == "__main__":
    unittest.main()
