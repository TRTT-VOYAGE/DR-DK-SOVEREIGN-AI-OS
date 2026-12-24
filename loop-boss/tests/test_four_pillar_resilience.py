import importlib.util
import json
import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
SPEC=importlib.util.spec_from_file_location("resilience_validator",ROOT/"resilience"/"validate_four_pillar_resilience.py")
MOD=importlib.util.module_from_spec(SPEC); SPEC.loader.exec_module(MOD)
DATA=json.loads((ROOT/"resilience"/"four-pillar-resilience.json").read_text())
class FourPillarResilienceTests(unittest.TestCase):
 def test_complete_topology(self): self.assertEqual(MOD.validate(DATA),[])
 def test_missing_bridge_loop_link(self):
  d=json.loads(json.dumps(DATA)); d["links"]=[x for x in d["links"] if x["id"]!="BRIDGE--LOOP"]
  self.assertTrue(any("six unique" in e for e in MOD.validate(d)))
 def test_one_way_link_rejected(self):
  d=json.loads(json.dumps(DATA)); d["links"][0]["bidirectional"]=False
  self.assertTrue(any("bidirectional" in e for e in MOD.validate(d)))
 def test_duplicate_edge_rejected(self):
  d=json.loads(json.dumps(DATA)); d["links"].append(dict(d["links"][0]))
  self.assertTrue(any("six unique" in e for e in MOD.validate(d)))
 def test_automatic_failover_forbidden(self):
  d=json.loads(json.dumps(DATA)); d["failure_model"]["automatic_failover"]=True
  self.assertTrue(any("automatic failover" in e for e in MOD.validate(d)))
 def test_runtime_claim_rejected(self):
  d=json.loads(json.dumps(DATA)); d["runtime"]="LIVE"
  self.assertTrue(any("runtime" in e for e in MOD.validate(d)))
 def test_authority_escalation_rejected(self):
  d=json.loads(json.dumps(DATA)); d["authority"]["automatic_merge"]=True
  self.assertTrue(any("automatic_merge" in e for e in MOD.validate(d)))
if __name__=="__main__": unittest.main()
