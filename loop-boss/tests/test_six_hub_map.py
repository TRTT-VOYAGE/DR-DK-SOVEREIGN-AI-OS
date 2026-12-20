import sys, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "architecture"))
from validate_six_hub_map import validate

class SixHubMapTests(unittest.TestCase):
    def test_six_hubs_and_five_supporting_repositories(self):
        self.assertEqual(validate(), [])

    def test_topology_counts_and_discovery_hold_are_enforced(self):
        self.assertEqual(validate(), [])

if __name__ == "__main__":
    unittest.main()
