import json
import threading
import unittest
from http.server import ThreadingHTTPServer
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from unittest.mock import patch
from pathlib import Path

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

    def test_public_ui_files_are_served(self):
        for path, expected in (("/", "text/html"), ("/styles.css", "text/css"),
                               ("/app.js", "application/javascript")):
            with self.subTest(path=path):
                with urlopen(self.base_url + path, timeout=3) as response:
                    self.assertEqual(response.status, 200)
                    self.assertIn(expected, response.headers.get("Content-Type", ""))

    def test_html_uses_local_dependency_free_browser_bundle(self):
        html = (Path(__file__).resolve().parents[1] / "index.html").read_text(encoding="utf-8")
        self.assertIn('src="./app.js"', html)
        self.assertNotIn("unpkg.com", html)
        self.assertNotIn("babel/standalone", html)
        self.assertNotIn("text/babel", html)

    def test_browser_bundle_uses_safe_dom_and_validated_links(self):
        source = (Path(__file__).resolve().parents[1] / "app.js").read_text(encoding="utf-8")
        self.assertIn("textContent", source)
        self.assertNotIn("innerHTML", source)
        self.assertIn('new URL(href,location.href)', source)

    def test_public_workspace_registry_is_served_as_json(self):
        with urlopen(self.base_url + "/platform/navigation/saas-workspaces.json", timeout=3) as response:
            self.assertEqual(response.status, 200)
            self.assertIn("application/json", response.headers.get("Content-Type", ""))
            registry = json.loads(response.read())
        self.assertEqual(len(registry["workspaces"]), 9)
        self.assertEqual(registry["workspaces"][0]["id"], "os")

    def test_repository_files_and_private_paths_are_not_served(self):
        forbidden = ("/main.py", "/diamond_brain.py", "/native_core.py",
                     "/tests/test_main_api.py", "/config/dk-100-trigger-registry.json",
                     "/Diamond%20King/memory/trtt_memory_log.md",
                     "/wrangler.ingress.toml", "/.git/config", "/app.jsx")
        for path in forbidden:
            with self.subTest(path=path):
                with self.assertRaises(HTTPError) as raised:
                    urlopen(self.base_url + path, timeout=3)
                self.assertEqual(raised.exception.code, 404)

    def test_head_requests_obey_the_same_static_allowlist(self):
        allowed = Request(self.base_url + "/app.js", method="HEAD")
        with urlopen(allowed, timeout=3) as response:
            self.assertEqual(response.status, 200)
            self.assertEqual(response.read(), b"")
        forbidden = Request(self.base_url + "/main.py", method="HEAD")
        with self.assertRaises(HTTPError) as raised:
            urlopen(forbidden, timeout=3)
        self.assertEqual(raised.exception.code, 404)

    def test_query_strings_do_not_break_api_route_matching(self):
        with patch("main.health_payload", return_value={"gateway": "online"}):
            with urlopen(self.base_url + "/api/health?probe=1", timeout=3) as response:
                self.assertEqual(response.status, 200)
                self.assertEqual(json.loads(response.read()), {"gateway": "online"})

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
