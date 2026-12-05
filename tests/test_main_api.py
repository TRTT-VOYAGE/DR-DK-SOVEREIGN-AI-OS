import json
import threading
import unittest
from http.server import ThreadingHTTPServer
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from unittest.mock import patch

from main import DRDKHandler
from diamond_brain import OllamaUnavailableError


class LocalGatewayAPITests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), DRDKHandler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base_url = f"http://127.0.0.1:{cls.server.server_port}"

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=2)

    def post(self, payload, content_type="application/json"):
        body = payload if isinstance(payload, bytes) else json.dumps(payload).encode("utf-8")
        request = Request(self.base_url + "/api/chat", data=body,
                          headers={"Content-Type": content_type}, method="POST")
        try:
            response = urlopen(request, timeout=3)
        except HTTPError as error:
            response = error
        with response:
            return response.status, json.loads(response.read().decode("utf-8"))

    @patch("diamond_brain.ask_brain", return_value="হ্যালো")
    def test_valid_json_message_returns_local_model_answer(self, ask):
        status, body = self.post({"message": "হ্যালো"})
        self.assertEqual(status, 200)
        self.assertEqual(body["answer"], "হ্যালো")
        self.assertEqual(body["source"], "local_ollama")
        ask.assert_called_once()

    def test_non_object_json_is_rejected(self):
        status, body = self.post(["hello"])
        self.assertEqual(status, 400)
        self.assertIn("object", body["error"])

    def test_non_string_message_is_rejected(self):
        status, body = self.post({"message": 123})
        self.assertEqual(status, 400)
        self.assertIn("string", body["error"])

    def test_invalid_json_is_rejected(self):
        status, body = self.post(b'{"message":')
        self.assertEqual(status, 400)
        self.assertEqual(body["error"], "Invalid JSON request")

    def test_wrong_content_type_is_rejected(self):
        status, body = self.post({"message": "hello"}, "text/plain")
        self.assertEqual(status, 415)
        self.assertIn("Content-Type", body["error"])

    def test_empty_and_oversized_messages_are_rejected(self):
        status, _ = self.post({"message": "  "})
        self.assertEqual(status, 400)
        status, _ = self.post({"message": "x" * 8001})
        self.assertEqual(status, 400)

    @patch("diamond_brain.ask_brain", side_effect=OllamaUnavailableError("internal URL must not leak"))
    def test_ollama_unavailable_maps_to_503_without_internal_details(self, _ask):
        status, body = self.post({"message": "hello"})
        self.assertEqual(status, 503)
        self.assertNotIn("internal URL", body["error"])

    @patch("diamond_brain.ask_brain", side_effect=RuntimeError("secret-path-or-stack-detail"))
    def test_internal_brain_error_is_sanitized(self, _ask):
        status, body = self.post({"message": "hello"})
        self.assertEqual(status, 502)
        self.assertNotIn("secret-path-or-stack-detail", body["error"])


if __name__ == "__main__":
    unittest.main()
