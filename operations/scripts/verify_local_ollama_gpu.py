"""Explicit, loopback-only Ollama inference preflight and VRAM allocation check.

Default mode is read-only and performs no inference. A real inference is executed
only with --run-inference and an already-installed model supplied via --model.
This tool never downloads models, starts Ollama, enables the provider registry,
or claims that VRAM allocation proves GPU compute utilization.
"""
from __future__ import annotations

import argparse
import http.client
import json
from datetime import datetime, timezone
from typing import Any, Callable

HOST = "127.0.0.1"
PORT = 11434
MAX_RESPONSE_BYTES = 2 * 1024 * 1024
PROMPT = "Reply with the single word READY."
TIMEOUT_SECONDS = 10.0


class VerificationError(RuntimeError):
    """Raised when the local Ollama API or its response contract is invalid."""


class OllamaGPUVerifier:
    def __init__(self, connection_factory: Callable[..., Any] = http.client.HTTPConnection):
        self._connection_factory = connection_factory

    def _request(self, path: str, payload: dict[str, Any] | None = None) -> dict[str, Any]:
        connection = self._connection_factory(HOST, PORT, timeout=TIMEOUT_SECONDS)
        body = None if payload is None else json.dumps(payload).encode("utf-8")
        headers = {"Accept": "application/json"}
        if body is not None:
            headers["Content-Type"] = "application/json"
        try:
            connection.request("GET" if body is None else "POST", path, body=body, headers=headers)
            response = connection.getresponse()
            raw = response.read(MAX_RESPONSE_BYTES + 1)
            if response.status < 200 or response.status >= 300:
                raise VerificationError(f"Local Ollama API returned HTTP {response.status}.")
            if len(raw) > MAX_RESPONSE_BYTES:
                raise VerificationError("Local Ollama API response exceeded the size limit.")
        except (OSError, TimeoutError, http.client.HTTPException) as exc:
            raise VerificationError("Local Ollama service is unavailable on 127.0.0.1:11434.") from exc
        finally:
            connection.close()
        try:
            value = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise VerificationError("Local Ollama API returned invalid JSON.") from exc
        if not isinstance(value, dict):
            raise VerificationError("Local Ollama API response must be a JSON object.")
        return value

    def verify(self, *, run_inference: bool = False, model: str | None = None) -> dict[str, Any]:
        if run_inference and (not isinstance(model, str) or not model.strip()):
            raise VerificationError("--model is required together with --run-inference.")
        version = self._request("/api/version")
        version_value = version.get("version")
        if not isinstance(version_value, str) or not version_value:
            raise VerificationError("Ollama version response is missing its version field.")

        tags = self._request("/api/tags")
        models = tags.get("models")
        if not isinstance(models, list):
            raise VerificationError("Ollama model-list response is invalid.")
        installed = []
        for item in models:
            if not isinstance(item, dict) or not isinstance(item.get("name"), str):
                raise VerificationError("Ollama returned an invalid installed-model entry.")
            installed.append(item["name"])

        result: dict[str, Any] = {
            "schema_version": "1.0",
            "probe": "local-ollama-gpu-verification",
            "timestamp_utc": datetime.now(timezone.utc).isoformat(),
            "endpoint": f"http://{HOST}:{PORT}",
            "ollama_version": version_value,
            "installed_model_count": len(installed),
            "inference_executed": False,
            "gpu_vram_allocated": False,
            "gpu_compute_usage_confirmed": False,
            "status": "PREFLIGHT_ONLY",
            "limitations": [
                "Preflight does not run inference or enable the provider.",
                "VRAM allocation is not proof of GPU compute utilization.",
                "This check observes only the local Ollama API; it does not inspect vendor GPU counters.",
            ],
        }
        if not run_inference:
            return result
        if not isinstance(model, str) or not model.strip():
            raise VerificationError("--model is required together with --run-inference.")
        if model not in installed:
            raise VerificationError("Requested model is not installed; no download was attempted.")

        generated = self._request("/api/generate", {
            "model": model,
            "prompt": PROMPT,
            "stream": False,
            "keep_alive": "60s",
        })
        if generated.get("done") is not True:
            raise VerificationError("Ollama did not confirm completion of the inference request.")

        process = self._request("/api/ps")
        running = process.get("models")
        if not isinstance(running, list):
            raise VerificationError("Ollama process-list response is invalid.")
        matching = [item for item in running if isinstance(item, dict)
                    and item.get("name") == model]
        if not matching:
            raise VerificationError("Inference completed, but the model was not visible in Ollama's process list.")
        size_vram = matching[0].get("size_vram")
        if isinstance(size_vram, bool) or not isinstance(size_vram, int) or size_vram < 0:
            size_vram = None

        result.update({
            "model": model,
            "inference_executed": True,
            "model_size_bytes": matching[0].get("size") if isinstance(matching[0].get("size"), int) else None,
            "model_vram_bytes": size_vram,
            "gpu_vram_allocated": bool(size_vram and size_vram > 0),
            "status": "INFERENCE_COMPLETED_GPU_VRAM_ALLOCATED" if size_vram and size_vram > 0
                      else "INFERENCE_COMPLETED_NO_GPU_VRAM_REPORTED",
        })
        return result


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify local Ollama readiness and optional GPU VRAM allocation.")
    parser.add_argument("--run-inference", action="store_true",
                        help="run one fixed, minimal inference using an already-installed model")
    parser.add_argument("--model", help="exact installed Ollama model name; required with --run-inference")
    args = parser.parse_args()
    if args.model and not args.run_inference:
        parser.error("--model requires --run-inference")
    try:
        report = OllamaGPUVerifier().verify(run_inference=args.run_inference, model=args.model)
    except VerificationError as exc:
        print(json.dumps({"status": "BLOCKED", "reason": str(exc)}, sort_keys=True))
        return 2
    print(json.dumps(report, indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
