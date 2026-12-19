import sys, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "architecture"))
from validate_six_hub_map import validate
class SixHubMapTests(unittest.TestCase):
    def test_six_hubs_and_supporting_layer(self):
        self.assertEqual(validate(), [])
if __name__ == "__main__":
    unittest.main()
