import copy
import importlib.util
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RESILIENCE = ROOT / "resilience"
SPEC = importlib.util.spec_from_file_location("edge_evidence", RESILIENCE / "validate_edge_evidence.py")
MOD = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MOD)
LEDGER = json.loads((RESILIENCE / "edge-evidence-ledger.json").read_text(encoding="utf-8"))
CONTRACT = json.loads((RESILIENCE / "four-pillar-resilience.json").read_text(encoding="utf-8"))

class EdgeEvidenceTests(unittest.TestCase):
    def test_complete_ledger(self):
        self.assertEqual(MOD.validate(LEDGER, CONTRACT), [])

    def test_missing_edge_rejected(self):
        ledger = copy.deepcopy(LEDGER)
        ledger["edges"].pop()
        self.assertTrue(any("six unique edge records" in e for e in MOD.validate(ledger, CONTRACT)))

    def test_duplicate_edge_rejected(self):
        ledger = copy.deepcopy(LEDGER)
        ledger["edges"][-1] = copy.deepcopy(ledger["edges"][0])
        self.assertTrue(any("six unique edge records" in e for e in MOD.validate(ledger, CONTRACT)))

    def test_dangling_edge_rejected(self):
        ledger = copy.deepcopy(LEDGER)
        ledger["edges"][0]["id"] = "BRIDGE--UNKNOWN"
        self.assertTrue(any("unknown or dangling" in e for e in MOD.validate(ledger, CONTRACT)))

    def test_missing_merge_evidence_rejected(self):
        ledger = copy.deepcopy(LEDGER)
        ledger["edges"][0]["evidence_refs"].remove(MOD.EXPECTED_COMMIT_URL)
        self.assertTrue(any("complete PR/commit/contract evidence" in e for e in MOD.validate(ledger, CONTRACT)))

    def test_runtime_claim_rejected(self):
        ledger = copy.deepcopy(LEDGER)
        ledger["edges"][0]["runtime_verified"] = True
        self.assertTrue(any("runtime_verified must remain false" in e for e in MOD.validate(ledger, CONTRACT)))

    def test_source_head_mismatch_rejected(self):
        ledger = copy.deepcopy(LEDGER)
        ledger["source_head_sha"] = "0" * 40
        self.assertTrue(any("source head SHA mismatch" in e for e in MOD.validate(ledger, CONTRACT)))

if __name__ == "__main__":
    unittest.main()
