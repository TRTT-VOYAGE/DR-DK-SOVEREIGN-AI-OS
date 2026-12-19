import sys, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "loop" / "spider-loop" / "validation"))
from validate_spider_loop import load, validate
class SpiderWebLoopTests(unittest.TestCase):
    def test_cycle_has_owner_merge_and_verified_return(self):
        c = load(ROOT / "loop" / "spider-loop" / "contract.json")
        self.assertLess(c["sequence"].index("OWNER_REVIEW_MERGE"), c["sequence"].index("VERIFY_MERGE"))
        self.assertLess(c["sequence"].index("VERIFY_MERGE"), c["sequence"].index("RETURN_TO_SPIDER_WEB"))
        self.assertIn("merge_commit_sha", c["merge_return_required_fields"])
    def test_one_child_pr_and_owner_authority(self):
        c = load(ROOT / "loop" / "spider-loop" / "contract.json")
        self.assertTrue(c["safety"]["one_child_pr_only"])
        self.assertFalse(c["safety"]["assistant_merge"])
        self.assertFalse(c["safety"]["assistant_self_approval"])
    def test_exclusions_are_present(self):
        c = load(ROOT / "loop" / "spider-loop" / "contract.json")
        self.assertGreaterEqual(len(c["exclusions"]), 3)
    def test_stale_evidence_is_not_accepted(self):
        c = load(ROOT / "loop" / "spider-loop" / "contract.json")
        self.assertIn("stale_or_missing_graph_evidence", c["hold_conditions"])
        s = load(ROOT / "loop" / "spider-loop" / "schemas" / "spider-task.schema.json")
        self.assertIn("STALE", s["properties"]["freshness_status"]["enum"])
    def test_validator(self):
        self.assertEqual(validate(), [])
if __name__ == "__main__": unittest.main()
