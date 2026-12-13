import copy
import json
import unittest
from pathlib import Path
from scripts.validate_godown_resource_module_layout import CATALOG_PATH, PLAN_PATH, validate_catalog

class GodownResourceModuleLayoutTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog=json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
        cls.plan=json.loads(PLAN_PATH.read_text(encoding="utf-8"))
    def test_catalog_matches_all_thirty_blueprint_candidates(self):
        self.assertEqual(validate_catalog(self.catalog,self.plan),[])
    def test_thirty_distinct_module_readmes_exist(self):
        rows=self.catalog["candidates"]; paths=[x["module_path"] for x in rows]
        self.assertEqual(len(rows),30); self.assertEqual(len(paths),len(set(paths)))
        self.assertTrue(all((Path(__file__).resolve().parents[2]/p).is_file() for p in paths))
    def test_ten_categories_are_used(self):
        self.assertEqual(len({x["category"] for x in self.catalog["candidates"]}),10)
    def test_all_candidates_remain_held_and_untransferred(self):
        self.assertTrue(all(x["decision"]=="HOLD" for x in self.catalog["candidates"]))
        self.assertTrue(all(x["transfer_status"]=="NOT_TRANSFERRED" for x in self.catalog["candidates"]))
        self.assertTrue(all(x["owner_approval"] is False for x in self.catalog["candidates"]))
    def test_duplicate_repository_id_is_rejected(self):
        data=copy.deepcopy(self.catalog); data["candidates"][1]["repository_id"]=data["candidates"][0]["repository_id"]
        self.assertTrue(any("duplicate repository_id" in e for e in validate_catalog(data,self.plan)))
    def test_unapproved_transfer_is_rejected(self):
        data=copy.deepcopy(self.catalog); data["candidates"][0]["transfer_status"]="TRANSFERRED"
        self.assertTrue(any("must remain NOT_TRANSFERRED" in e for e in validate_catalog(data,self.plan)))
    def test_unknown_category_is_rejected(self):
        data=copy.deepcopy(self.catalog); data["candidates"][0]["category"]="misc"
        self.assertTrue(any("unknown category" in e for e in validate_catalog(data,self.plan)))
if __name__=="__main__": unittest.main()
