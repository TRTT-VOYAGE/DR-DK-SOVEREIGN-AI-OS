import unittest

from scripts.validate_godown_30_promotion_plan import validate


class GodownThirtyPromotionPlanTests(unittest.TestCase):
    def test_blueprint_policy_and_all_candidates(self):
        self.assertEqual(validate(), [])

    def test_all_thirty_remain_unapproved_and_untransferred(self):
        import json
        from pathlib import Path

        plan = json.loads((Path(__file__).resolve().parents[2] / "governance/registry/godown-30-resource-promotion-plan.json").read_text())
        self.assertEqual(len(plan["candidates"]), 30)
        self.assertEqual(plan["summary"]["approved_count"], 0)
        self.assertEqual(plan["summary"]["transferred_count"], 0)
        self.assertEqual(plan["transfer_payloads"], [])

    def test_three_batches_are_complete(self):
        import json
        from pathlib import Path

        plan = json.loads((Path(__file__).resolve().parents[2] / "governance/registry/godown-30-resource-promotion-plan.json").read_text())
        self.assertEqual([sum(x["batch"] == b for x in plan["candidates"]) for b in (1, 2, 3)], [10, 10, 10])


if __name__ == "__main__":
    unittest.main()
