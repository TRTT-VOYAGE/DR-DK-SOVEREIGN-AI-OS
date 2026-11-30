import json
import unittest
from unittest.mock import patch
from diamond_brain import ask_brain

class FakeResponse:
    def __enter__(self): return self
    def __exit__(self, *args): return False
    def read(self):
        return json.dumps({"message":{"content":"হ্যালো"}}).encode("utf-8")

class DiamondBrainTests(unittest.TestCase):
    @patch("diamond_brain._ask_with_langchain", return_value=None)
    @patch("diamond_brain.urlopen", return_value=FakeResponse())
    def test_http_fallback_returns_model_answer(self, _urlopen, _langchain):
        self.assertEqual(ask_brain("হ্যালো"), "হ্যালো")

    def test_empty_prompt_is_rejected(self):
        with self.assertRaises(ValueError):
            ask_brain("   ")

    def test_oversized_prompt_is_rejected(self):
        with self.assertRaises(ValueError):
            ask_brain("x" * 8001)

    def test_embedded_nul_is_rejected_before_runtime(self):
        with self.assertRaisesRegex(ValueError, "NUL"):
            ask_brain("hello\\x00world")

if __name__ == "__main__":
    unittest.main()
