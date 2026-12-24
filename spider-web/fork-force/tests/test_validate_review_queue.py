import importlib.util, json, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
SPEC=importlib.util.spec_from_file_location("validator",ROOT/"validation"/"validate_review_queue.py")
MOD=importlib.util.module_from_spec(SPEC); SPEC.loader.exec_module(MOD)
DATA=json.loads((ROOT/"review-queue-2026-12-24.json").read_text())
class ReviewQueueTests(unittest.TestCase):
 def test_baseline(self): self.assertEqual(MOD.validate(DATA),[])
 def test_duplicate_repository(self):
  d=json.loads(json.dumps(DATA)); d["rows"][1]["repository"]=d["rows"][0]["repository"]
  self.assertTrue(any("unique" in e for e in MOD.validate(d)))
 def test_duplicate_id(self):
  d=json.loads(json.dumps(DATA)); d["rows"][1]["repository_id"]=d["rows"][0]["repository_id"]
  self.assertTrue(any("unique" in e for e in MOD.validate(d)))
 def test_wrong_coverage(self):
  d=json.loads(json.dumps(DATA)); d["rows"].pop()
  self.assertTrue(any("exactly 332" in e for e in MOD.validate(d)))
 def test_rights_not_assessed(self):
  d=json.loads(json.dumps(DATA)); d["rows"][0]["commercial_rights"]="APPROVED"
  self.assertTrue(any("commercial_rights" in e for e in MOD.validate(d)))
 def test_runtime_stays_disabled(self):
  d=json.loads(json.dumps(DATA)); d["rows"][0]["runtime_enabled"]=True
  self.assertTrue(any("safety boundary" in e for e in MOD.validate(d)))
 def test_priority_reconciles(self):
  d=json.loads(json.dumps(DATA)); target=next(r for r in d["rows"] if r["review_priority"]=="HIGH"); target["review_priority"]="STANDARD"
  self.assertTrue(any("priority mismatch" in e for e in MOD.validate(d)))
if __name__=="__main__": unittest.main()
