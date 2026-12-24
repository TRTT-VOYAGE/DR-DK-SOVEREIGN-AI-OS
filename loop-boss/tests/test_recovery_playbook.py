import copy
import importlib.util
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("recovery_playbook", ROOT / "validate_recovery_playbook.py")
MOD = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MOD)
PLAYBOOK = json.loads((ROOT / "recovery-playbook.json").read_text(encoding="utf-8"))
CONTRACT = json.loads((ROOT / "four-pillar-resilience.json").read_text(encoding="utf-8"))

class RecoveryPlaybookTests(unittest.TestCase):
    def test_all_ten_scenarios_valid(self):
        self.assertEqual(MOD.validate(PLAYBOOK, CONTRACT), [])

    def test_missing_failure_scenario_rejected(self):
        data = copy.deepcopy(PLAYBOOK)
        data["failure_scenarios"].pop()
        self.assertTrue(any("exactly ten unique" in e for e in MOD.validate(data, CONTRACT)))

    def test_duplicate_scenario_rejected(self):
        data = copy.deepcopy(PLAYBOOK)
        data["failure_scenarios"][-1] = copy.deepcopy(data["failure_scenarios"][0])
        self.assertTrue(any("exactly ten unique" in e for e in MOD.validate(data, CONTRACT)))

    def test_edge_route_cannot_use_failed_edge(self):
        data = copy.deepcopy(PLAYBOOK)
        data["failure_scenarios"][0]["route"] = ["BRIDGE", "STAIR"]
        self.assertTrue(any("traverses failed edge" in e for e in MOD.validate(data, CONTRACT)))

    def test_route_cannot_use_unknown_edge(self):
        data = copy.deepcopy(PLAYBOOK)
        data["failure_scenarios"][0]["route"] = ["BRIDGE", "SPIDER_WEB", "STAIR"]
        # BRIDGE--SPIDER_WEB and SPIDER_WEB--STAIR exist; replace with a genuinely invalid node route.
        data["failure_scenarios"][0]["route"] = ["BRIDGE", "UNKNOWN", "STAIR"]
        self.assertTrue(any("unknown pillar" in e for e in MOD.validate(data, CONTRACT)))

    def test_pillar_route_excludes_failed_node(self):
        data = copy.deepcopy(PLAYBOOK)
        data["failure_scenarios"][6]["route"] = ["BRIDGE", "STAIR", "SPIDER_WEB", "LOOP"]
        self.assertTrue(any("includes unavailable pillar" in e for e in MOD.validate(data, CONTRACT)))

    def test_automatic_failover_rejected(self):
        data = copy.deepcopy(PLAYBOOK)
        data["recovery_policy"]["automatic_failover"] = True
        self.assertTrue(any("automatic_failover must remain false" in e for e in MOD.validate(data, CONTRACT)))

    def test_missing_checkpoint_field_rejected(self):
        data = copy.deepcopy(PLAYBOOK)
        data["recovery_policy"]["checkpoint_required_fields"].remove("head_sha")
        self.assertTrue(any("checkpoint must require" in e for e in MOD.validate(data, CONTRACT)))

    def test_missing_owner_gate_rejected(self):
        data = copy.deepcopy(PLAYBOOK)
        data["recovery_policy"]["resume_requires_owner_approval"] = False
        self.assertTrue(any("resume must require Owner approval" in e for e in MOD.validate(data, CONTRACT)))

if __name__ == "__main__":
    unittest.main()
