import json
import unittest
from pathlib import Path

from scripts.dispatch_owned_forks import REGISTRY_PATH as DISPATCH_REGISTRY_PATH, validate_envelope
from scripts.rollout_worker_receivers import REGISTRY_PATH as ROLLOUT_REGISTRY_PATH


class DispatchOwnedForksTests(unittest.TestCase):
    def test_both_workers_use_the_existing_canonical_registry(self):
        expected = Path(__file__).resolve().parents[2] / "governance" / "registry" / "repositories.json"
        self.assertEqual(DISPATCH_REGISTRY_PATH, expected)
        self.assertEqual(ROLLOUT_REGISTRY_PATH, expected)
        self.assertTrue(expected.is_file())
        registry = json.loads(expected.read_text(encoding="utf-8"))
        self.assertIsInstance(registry.get("repository_records"), list)
    def test_builds_expected_allowlisted_repository_dispatch_envelope(self):
        payload = validate_envelope("os-ai-health-and-rules-sync", "Owner note")
        self.assertEqual(payload["event_type"], "drdk-os-command")
        self.assertEqual(payload["client_payload"]["origin"], "DR-DK-SOVEREIGN-AI-OS")
        self.assertEqual(payload["client_payload"]["command"], "os-ai-health-and-rules-sync")

    def test_rejects_non_slug_command(self):
        with self.assertRaises(ValueError):
            validate_envelope("Bad Command; rm -rf /", "note")

    def test_rejects_unimplemented_but_well_formed_command(self):
        with self.assertRaises(ValueError):
            validate_envelope("run-arbitrary-code", "note")

    def test_rejects_note_over_500_characters(self):
        with self.assertRaises(ValueError):
            validate_envelope("os-ai-health-and-rules-sync", "x" * 501)


if __name__ == "__main__":
    unittest.main()
