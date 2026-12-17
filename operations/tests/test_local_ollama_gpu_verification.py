import json
import unittest
from unittest.mock import patch

from operations.scripts.verify_local_ollama_gpu import OllamaGPUVerifier, VerificationError


class FakeResponse:
    def __init__(self, payload, status=200):
        self.status = status
        self._payload = json.dumps(payload).encode("utf-8")

    def read(self, limit):
        return self._payload[:limit]


class FakeConnection:
    responses = []
    requests = []

    def __init__(self, host, port, timeout):
        self.host = host
        self.port = port
        self.timeout = timeout
        self.payload = None

    def request(self, method, path, body=None, headers=None):
        self.requests.append((self.host, self.port, method, path, body))
        self.payload = body

    def getresponse(self):
        return FakeResponse(self.responses.pop(0))

    def close(self):
        pass


class LocalOllamaGPUVerificationTests(unittest.TestCase):
    def setUp(self):
        FakeConnection.requests = []

    def verifier(self, responses):
        FakeConnection.responses = list(responses)
        return OllamaGPUVerifier(connection_factory=FakeConnection)

    def test_default_preflight_does_not_run_inference(self):
        verifier = self.verifier([
            {"version": "0.5.0"},
            {"models": [{"name": "tiny-local:latest"}]},
        ])
        result = verifier.verify()
        self.assertEqual(result["status"], "PREFLIGHT_ONLY")
        self.assertFalse(result["inference_executed"])
        self.assertFalse(result["gpu_compute_usage_confirmed"])
        self.assertEqual([item[3] for item in FakeConnection.requests],
                         ["/api/version", "/api/tags"])

    def test_explicit_inference_reports_vram_allocation_not_compute_usage(self):
        verifier = self.verifier([
            {"version": "0.5.0"},
            {"models": [{"name": "tiny-local:latest"}]},
            {"done": True, "response": "READY"},
            {"models": [{"name": "tiny-local:latest", "size": 1000, "size_vram": 800}]},
        ])
        result = verifier.verify(run_inference=True, model="tiny-local:latest")
        self.assertTrue(result["inference_executed"])
        self.assertTrue(result["gpu_vram_allocated"])
        self.assertFalse(result["gpu_compute_usage_confirmed"])
        self.assertEqual(result["model_vram_bytes"], 800)

    def test_cpu_only_or_missing_vram_reports_no_gpu_vram(self):
        verifier = self.verifier([
            {"version": "0.5.0"},
            {"models": [{"name": "tiny-local:latest"}]},
            {"done": True},
            {"models": [{"name": "tiny-local:latest", "size": 1000, "size_vram": 0}]},
        ])
        result = verifier.verify(run_inference=True, model="tiny-local:latest")
        self.assertFalse(result["gpu_vram_allocated"])
        self.assertFalse(result["gpu_compute_usage_confirmed"])

    def test_model_not_installed_fails_without_inference_or_download(self):
        verifier = self.verifier([
            {"version": "0.5.0"},
            {"models": [{"name": "other:latest"}]},
        ])
        with self.assertRaises(VerificationError):
            verifier.verify(run_inference=True, model="missing:latest")
        self.assertEqual([item[3] for item in FakeConnection.requests],
                         ["/api/version", "/api/tags"])

    def test_invalid_process_list_fails_closed(self):
        verifier = self.verifier([
            {"version": "0.5.0"},
            {"models": [{"name": "tiny-local:latest"}]},
            {"done": True},
            {"models": []},
        ])
        with self.assertRaises(VerificationError):
            verifier.verify(run_inference=True, model="tiny-local:latest")

    def test_no_model_argument_fails_before_network(self):
        verifier = self.verifier([])
        with self.assertRaises(VerificationError):
            verifier.verify(run_inference=True)
        self.assertEqual(FakeConnection.requests, [])


if __name__ == "__main__":
    unittest.main()
