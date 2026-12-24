import copy
import importlib.util
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODULE_PATH = ROOT / "continuous-work-cycle" / "validation" / "validate_pr_chain.py"
spec = importlib.util.spec_from_file_location("validate_pr_chain", MODULE_PATH)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class PRChainValidationTests(unittest.TestCase):
    def setUp(self):
        self.chain = module.load()

    def test_synthetic_ten_stage_chain_is_valid(self):
        self.assertEqual(module.validate_chain(self.chain), [])

    def test_variable_bridge_and_stair_counts_are_supported(self):
        chain = copy.deepcopy(self.chain)
        chain["stages"].insert(3, {
            "sequence": 4, "stage_id": "bridge-03", "stage_type": "BRIDGE",
            "status": "PASS", "evidence_refs": ["SYNTHETIC-BRIDGE-03"]
        })
        for index, stage in enumerate(chain["stages"], start=1):
            stage["sequence"] = index
        self.assertEqual(module.validate_chain(chain), [])

    def test_spider_web_cannot_precede_bridge_and_stair(self):
        chain = copy.deepcopy(self.chain)
        chain["stages"][1]["stage_type"] = "SPIDER_WEB"
        self.assertTrue(any("stage order" in error for error in module.validate_chain(chain)))

    def test_bridge_cannot_restart_after_stair(self):
        chain = copy.deepcopy(self.chain)
        chain["stages"][4]["stage_type"] = "BRIDGE"
        self.assertTrue(any("stage order" in error for error in module.validate_chain(chain)))

    def test_downstream_stage_cannot_start_after_unpassed_stage(self):
        chain = copy.deepcopy(self.chain)
        chain["stages"][4]["status"] = "PASS"
        chain["stages"][4]["evidence_refs"] = ["SYNTHETIC-OUT-OF-ORDER"]
        self.assertTrue(any("downstream stage cannot start" in error for error in module.validate_chain(chain)))

    def test_pass_requires_evidence(self):
        chain = copy.deepcopy(self.chain)
        chain["stages"][0]["evidence_refs"] = []
        self.assertTrue(any("PASS requires" in error for error in module.validate_chain(chain)))

    def test_merge_requires_real_merge_sha(self):
        chain = copy.deepcopy(self.chain)
        for stage in chain["stages"][:8]:
            stage["status"] = "PASS"
            stage["evidence_refs"] = ["SYNTHETIC"]
        self.assertTrue(any("MERGE stage PASS requires" in error for error in module.validate_chain(chain)))

    def test_readback_must_match_merge_sha(self):
        chain = copy.deepcopy(self.chain)
        for stage in chain["stages"][:8]:
            stage["status"] = "PASS"
            stage["evidence_refs"] = ["SYNTHETIC"]
        chain["merge"] = {"merged": True, "merge_sha": "a" * 40, "default_branch_readback_sha": "b" * 40}
        chain["stages"][8]["status"] = "PASS"
        chain["stages"][8]["evidence_refs"] = ["SYNTHETIC"]
        self.assertTrue(any("must equal" in error for error in module.validate_chain(chain)))

    def test_loop_handoff_requires_parent_merge_lineage(self):
        chain = copy.deepcopy(self.chain)
        for stage in chain["stages"][:9]:
            stage["status"] = "PASS"
            stage["evidence_refs"] = ["SYNTHETIC"]
        merge_sha = "a" * 40
        chain["merge"] = {"merged": True, "merge_sha": merge_sha, "default_branch_readback_sha": merge_sha}
        chain["stages"][9]["status"] = "PASS"
        chain["stages"][9]["evidence_refs"] = ["SYNTHETIC"]
        chain["next_task"] = {
            "status": "PROPOSED", "task_id": "SYNTHETIC-TASK-002",
            "parent_pr_url": chain["pr"]["url"], "parent_merge_sha": "b" * 40
        }
        self.assertTrue(any("parent merge SHA" in error for error in module.validate_chain(chain)))

    def test_stage_ids_must_be_unique(self):
        chain = copy.deepcopy(self.chain)
        chain["stages"][2]["stage_id"] = chain["stages"][1]["stage_id"]
        self.assertTrue(any("stage_id values must be unique" in error for error in module.validate_chain(chain)))


if __name__ == "__main__":
    unittest.main()
