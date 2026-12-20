import sys, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "architecture"))
from validate_six_hub_map import validate
from validate_blueprint_readiness import validate as validate_master_blueprint

class SixHubMapTests(unittest.TestCase):
    def test_six_hubs_five_engines_and_four_domain_slots(self):
        self.assertEqual(validate(), [])

    def test_fifteen_slot_counts_and_discovery_identity_are_enforced(self):
        self.assertEqual(validate(), [])
        self.assertEqual(validate_master_blueprint(), [])

if __name__ == "__main__":
    unittest.main()
