#!/usr/bin/env python3
"""DR-DK SOVEREIGN AI OS local gateway; Python standard-library only."""
from __future__ import annotations
import json, os
from urllib.parse import urlsplit
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from native_core import native_core_status
from diamond_brain import OllamaUnavailableError
from urllib.error import URLError
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
HOST = "127.0.0.1"
PORT = int(os.environ.get("DRDK_PORT", "8000"))
OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://127.0.0.1:11434")
MODEL = os.environ.get("OLLAMA_MODEL", "llama3")


def _canonical_model_name(name: str) -> str:
    value = name.strip()
    return value if ":" in value else value + ":latest"


def probe_ollama() -> dict:
    """Check that Ollama responds and the configured model is installed."""
    try:
        with urlopen(OLLAMA_URL.rstrip("/") + "/api/tags", timeout=3) as response:
            payload = json.loads(response.read(1024 * 1024).decode("utf-8"))
        if not isinstance(payload, dict) or not isinstance(payload.get("models"), list):
            return {"status": "invalid_response", "reachable": True, "model_available": False}
        expected = _canonical_model_name(MODEL)
        installed = {
            item.get("name")
            for item in payload["models"]
            if isinstance(item, dict) and isinstance(item.get("name"), str)
        }
        available = expected in installed
        return {
            "status": "ready" if available else "model_missing",
            "reachable": True,
            "model_available": available,
        }
    except (URLError, TimeoutError, OSError):
        return {"status": "unreachable", "reachable": False, "model_available": False}
    except (json.JSONDecodeError, UnicodeDecodeError, AttributeError, TypeError, ValueError):
        return {"status": "invalid_response", "reachable": True, "model_available": False}


def health_payload() -> dict:
    ollama = probe_ollama()
    return {
        "system": "DR-DK SOVEREIGN AI OS",
        "gateway": "online",
        "readiness": "ready" if ollama["status"] == "ready" else "not_ready",
        "model": MODEL,
        "ollama": ollama,
        "native_core": native_core_status(),
    }


class DRDKHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def _security_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Permissions-Policy", "camera=(), microphone=(), geolocation=()")

    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self._security_headers()
        self.end_headers()
        self.wfile.write(body)

    def _serve_public_file(self, route, include_body=True):
        # The repository root contains project memory, source, tests and config.
        # Only files required by the browser UI are exposed to HTTP clients.
        public_files = {
            "/": ("index.html", "text/html; charset=utf-8"),
            "/index.html": ("index.html", "text/html; charset=utf-8"),
            "/styles.css": ("styles.css", "text/css; charset=utf-8"),
            "/app.jsx": ("app.jsx", "text/babel; charset=utf-8"),
            "/platform/navigation/saas-workspaces.json": ("platform/navigation/saas-workspaces.json", "application/json; charset=utf-8"),
        }
        entry = public_files.get(route)
        if entry is None:
            self.send_error(404, "Not found")
            return
        filename, content_type = entry
        try:
            body = (ROOT / filename).read_bytes()
        except OSError:
            self.send_error(404, "Not found")
            return
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self._security_headers()
        self.end_headers()
        if include_body:
            self.wfile.write(body)

    def do_GET(self):
        route = urlsplit(self.path).path
        if route == "/api/health":
            # HTTP 200 means the diagnostic endpoint is alive; readiness is explicit
            # in the payload and requires both Ollama and the configured model.
            self.send_json(200, health_payload())
            return
        self._serve_public_file(route)

    def do_HEAD(self):
        # HEAD must obey the same allowlist as GET.
        route = urlsplit(self.path).path
        self._serve_public_file(route, include_body=False)

    def do_POST(self):
        if urlsplit(self.path).path != "/api/chat":
            self.send_json(404, {"error": "Route not found"})
            return
        try:
            content_type = self.headers.get("Content-Type", "").split(";", 1)[0].strip().lower()
            if content_type != "application/json":
                self.send_json(415, {"error": "Content-Type must be application/json"})
                return
            size = int(self.headers.get("Content-Length", "0"))
            if size < 1 or size > 200000:
                self.send_json(400, {"error": "Request must be 1 byte to 200 KB"})
                return
            raw = self.rfile.read(size)
            if len(raw) != size:
                self.send_json(400, {"error": "Request body length does not match Content-Length"})
                return
            data = json.loads(raw.decode("utf-8"))
            if not isinstance(data, dict):
                self.send_json(400, {"error": "JSON request must be an object"})
                return
            message = data.get("message")
            if not isinstance(message, str):
                self.send_json(400, {"error": "Message must be a string"})
                return
            message = message.strip()
            if not message or len(message) > 8000:
                self.send_json(400, {"error": "Message is required (maximum 8000 characters)"})
                return
            from diamond_brain import ask_brain
            answer = ask_brain(message, model=MODEL, ollama_url=OLLAMA_URL)
            self.send_json(200, {"answer": answer, "model": MODEL, "source": "local_ollama"})
        except (ValueError, json.JSONDecodeError, UnicodeDecodeError):
            self.send_json(400, {"error": "Invalid JSON request"})
        except OllamaUnavailableError:
            self.send_json(503, {"error": "Local Ollama service is unavailable. Check that Ollama is running and the configured model is installed."})
        except Exception:
            self.send_json(502, {"error": "Brain request failed. Check the local gateway logs."})


if __name__ == "__main__":
    print(f"DR-DK gateway: http://{HOST}:{PORT}")
    print(f"Ollama: {OLLAMA_URL} | model: {MODEL}")
    print("Local-only server. Press Ctrl+C to stop.")
    ThreadingHTTPServer((HOST, PORT), DRDKHandler).serve_forever()
