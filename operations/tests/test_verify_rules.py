import unittest

from scripts.verify_rules import find_secret_matches


class SecretPatternTests(unittest.TestCase):
    def test_clean_text_has_no_match(self):
        self.assertEqual(find_secret_matches("ordinary documentation text"), [])

    def test_github_classic_token_shape_is_detected(self):
        candidate = "ghp" + "_" + ("A" * 36)
        self.assertIn("GitHub classic token", find_secret_matches(candidate))

    def test_fine_grained_token_shape_is_detected(self):
        candidate = "github" + "_pat" + "_" + ("b" * 30)
        self.assertIn("GitHub fine-grained token", find_secret_matches(candidate))

    def test_openai_key_shape_is_detected(self):
        candidate = "sk" + "-" + ("C" * 32)
        self.assertIn("API key pattern", find_secret_matches(candidate))

    def test_google_key_shape_is_detected(self):
        candidate = "AIza" + ("D" * 35)
        self.assertIn("Google API key", find_secret_matches(candidate))


if __name__ == "__main__":
    unittest.main()
