import json
import unittest
from urllib.error import URLError
from unittest.mock import patch

from main import health_payload, probe_ollama


class FakeResponse:
    def __init__(self, payload):
        self.payload = payload

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def read(self, _limit=-1):
        return json.dumps(self.payload).encode("utf-8")


class LocalBrainHealthTests(unittest.TestCase):
    @patch("main.urlopen", return_value=FakeResponse({"models": [{"name": "llama3:latest"}]}))
    def test_configured_model_available_is_ready(self, _urlopen):
        result = probe_ollama()
        self.assertEqual(result, {"status": "ready", "reachable": True, "model_available": True})

    @patch("main.urlopen", return_value=FakeResponse({"models": [{"name": "mistral:latest"}]}))
    def test_missing_model_is_not_ready(self, _urlopen):
        result = probe_ollama()
        self.assertEqual(result["status"], "model_missing")
        self.assertTrue(result["reachable"])
        self.assertFalse(result["model_available"])

    @patch("main.urlopen", side_effect=URLError("connection refused"))
    def test_unreachable_ollama_is_not_ready(self, _urlopen):
        result = probe_ollama()
        self.assertEqual(result["status"], "unreachable")
        self.assertFalse(result["reachable"])

    @patch("main.urlopen", return_value=FakeResponse({"unexpected": []}))
    def test_invalid_tags_shape_is_not_ready(self, _urlopen):
        result = probe_ollama()
        self.assertEqual(result["status"], "invalid_response")
        self.assertTrue(result["reachable"])

    @patch("main.urlopen", return_value=FakeResponse({"models": [{"name": "llama3:latest"}]}))
    def test_health_payload_requires_model_readiness(self, _urlopen):
        result = health_payload()
        self.assertEqual(result["gateway"], "online")
        self.assertEqual(result["readiness"], "ready")
        self.assertEqual(result["ollama"]["status"], "ready")


if __name__ == "__main__":
    unittest.main()
