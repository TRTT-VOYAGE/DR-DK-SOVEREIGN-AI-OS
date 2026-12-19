import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "loop" / "spider-loop" / "validation"))
from validate_spider_loop import load, validate


class SpiderWebLoopTests(unittest.TestCase):
    def test_cycle_sequence_matches_contract(self):
        contract = load(ROOT / "loop" / "spider-loop" / "contract.json")
        self.assertEqual(
            contract["sequence"],
            [
                "SPIDER_WEB_SELECT",
                "LOOP_BOSS_GATE",
                "GUP_PLAN_PREFLIGHT",
                "RESOLVE_SINGLE_OWNING_HUB",
                "LOOP_BOSS_ACCEPT_TASK_ENVELOPE",
                "TRTT_LOOP_CONNECT",
                "TRTT_LOOP_PLAN",
                "TRTT_LOOP_BUILD",
                "TRTT_LOOP_CHECK",
                "TRTT_LOOP_VERIFY",
                "TRTT_LOOP_REPORT",
                "OWNER_REVIEW_MERGE",
                "VERIFY_MERGE",
                "RETURN_TO_SPIDER_WEB",
            ],
        )

    def test_cycle_has_owner_merge_and_verified_return(self):
        contract = load(ROOT / "loop" / "spider-loop" / "contract.json")
        self.assertLess(
            contract["sequence"].index("OWNER_REVIEW_MERGE"),
            contract["sequence"].index("VERIFY_MERGE"),
        )
        self.assertLess(
            contract["sequence"].index("VERIFY_MERGE"),
            contract["sequence"].index("RETURN_TO_SPIDER_WEB"),
        )
        self.assertIn("merge_commit_sha", contract["merge_return_required_fields"])

    def test_one_child_pr_and_owner_authority(self):
        contract = load(ROOT / "loop" / "spider-loop" / "contract.json")
        self.assertTrue(contract["safety"]["one_child_pr_only"])
        self.assertFalse(contract["safety"]["assistant_merge"])
        self.assertFalse(contract["safety"]["assistant_self_approval"])

    def test_exclusions_are_present(self):
        contract = load(ROOT / "loop" / "spider-loop" / "contract.json")
        self.assertGreaterEqual(len(contract["exclusions"]), 3)

    def test_stale_evidence_is_not_accepted(self):
        contract = load(ROOT / "loop" / "spider-loop" / "contract.json")
        self.assertIn("stale_or_missing_graph_evidence", contract["hold_conditions"])
        schema = load(ROOT / "loop" / "spider-loop" / "schemas" / "spider-task.schema.json")
        self.assertIn("STALE", schema["properties"]["freshness_status"]["enum"])

    def test_validator(self):
        self.assertEqual(validate(), [])


if __name__ == "__main__":
    unittest.main()
