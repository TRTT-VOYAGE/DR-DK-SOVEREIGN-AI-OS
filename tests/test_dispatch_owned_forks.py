import unittest

from scripts.dispatch_owned_forks import validate_envelope


class DispatchOwnedForksTests(unittest.TestCase):
    def test_builds_expected_repository_dispatch_envelope(self):
        payload = validate_envelope("os-ai-health-sync", "Owner note")
        self.assertEqual(payload["event_type"], "drdk-os-command")
        self.assertEqual(payload["client_payload"]["origin"], "DR-DK-SOVEREIGN-AI-OS")
        self.assertEqual(payload["client_payload"]["command"], "os-ai-health-sync")

    def test_rejects_non_slug_command(self):
        with self.assertRaises(ValueError):
            validate_envelope("Bad Command; rm -rf /", "note")

    def test_rejects_note_over_500_characters(self):
        with self.assertRaises(ValueError):
            validate_envelope("valid-command", "x" * 501)


if __name__ == "__main__":
    unittest.main()
