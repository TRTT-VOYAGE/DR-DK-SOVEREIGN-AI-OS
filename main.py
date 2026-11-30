#!/usr/bin/env python3
"""DR-DK SOVEREIGN AI OS local gateway; Python standard-library only."""
from __future__ import annotations
import json, os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from native_core import native_core_status
from urllib.error import URLError

ROOT = Path(__file__).resolve().parent
HOST = "127.0.0.1"
PORT = int(os.environ.get("DRDK_PORT", "8000"))
OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://127.0.0.1:11434")
MODEL = os.environ.get("OLLAMA_MODEL", "llama3")

class DRDKHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)
    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)
    def do_GET(self):
        if self.path == "/api/health":
            self.send_json(200, {"system":"DR-DK SOVEREIGN AI OS","gateway":"online","model":MODEL,"ollama_url":OLLAMA_URL,"native_core":native_core_status()})
            return
        if self.path == "/":
            self.path = "/index.html"
        return super().do_GET()
    def do_POST(self):
        if self.path != "/api/chat":
            self.send_json(404, {"error":"Route not found"})
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if size < 1 or size > 200000:
                self.send_json(400, {"error":"Request must be 1 byte to 200 KB"}); return
            data = json.loads(self.rfile.read(size).decode("utf-8"))
            message = str(data.get("message", "")).strip()
            if not message or len(message) > 8000:
                self.send_json(400, {"error":"Message is required (maximum 8000 characters)"}); return
            from diamond_brain import ask_brain
            answer = ask_brain(message, model=MODEL, ollama_url=OLLAMA_URL)
            self.send_json(200, {"answer":answer,"model":MODEL,"source":"local_ollama"})
        except (ValueError, json.JSONDecodeError):
            self.send_json(400, {"error":"Invalid JSON request"})
        except URLError:
            self.send_json(503, {"error":"Ollama is unreachable. Start Ollama and run: ollama run llama3"})
        except Exception as exc:
            self.send_json(500, {"error":f"Brain request failed: {type(exc).__name__}: {exc}"})

if __name__ == "__main__":
    print(f"DR-DK gateway: http://{HOST}:{PORT}")
    print(f"Ollama: {OLLAMA_URL} | model: {MODEL}")
    print("Local-only server. Press Ctrl+C to stop.")
    ThreadingHTTPServer((HOST, PORT), DRDKHandler).serve_forever()
