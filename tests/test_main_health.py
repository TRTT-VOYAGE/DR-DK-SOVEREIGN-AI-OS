import unittest
from unittest.mock import patch

from main import health_payload, probe_ollama
from model_provider import ProviderConfigurationError, ProviderResponseError, ProviderUnavailableError


class FakeProvider:
    def __init__(self, names):
        self.names = names
    def list_models(self):
        return self.names


class LocalBrainHealthTests(unittest.TestCase):
    @patch("main.create_model_provider", return_value=FakeProvider(["llama3:latest"]))
    def test_configured_model_available_is_ready(self, _factory):
        self.assertEqual(probe_ollama(), {"status": "ready", "reachable": True, "model_available": True})

    @patch("main.create_model_provider", return_value=FakeProvider(["mistral:latest"]))
    def test_missing_model_is_not_ready(self, _factory):
        result = probe_ollama()
        self.assertEqual(result["status"], "model_missing")
        self.assertTrue(result["reachable"])
        self.assertFalse(result["model_available"])

    @patch("main.create_model_provider", side_effect=ProviderUnavailableError("offline"))
    def test_unreachable_provider_is_not_ready(self, _factory):
        result = probe_ollama()
        self.assertEqual(result["status"], "unreachable")
        self.assertFalse(result["reachable"])

    @patch("main.create_model_provider", side_effect=ProviderResponseError("bad response"))
    def test_invalid_provider_response_is_not_ready(self, _factory):
        result = probe_ollama()
        self.assertEqual(result["status"], "invalid_response")
        self.assertTrue(result["reachable"])

    @patch("main.create_model_provider", side_effect=ProviderConfigurationError("unsupported"))
    def test_unsupported_provider_is_not_ready(self, _factory):
        result = probe_ollama()
        self.assertEqual(result["status"], "unsupported_provider")
        self.assertFalse(result["reachable"])

    @patch("main.create_model_provider", return_value=FakeProvider(["llama3:latest"]))
    def test_health_payload_requires_provider_model_readiness(self, _factory):
        result = health_payload()
        self.assertEqual(result["gateway"], "online")
        self.assertEqual(result["readiness"], "ready")
        self.assertEqual(result["ollama"]["status"], "ready")


if __name__ == "__main__":
    unittest.main()
