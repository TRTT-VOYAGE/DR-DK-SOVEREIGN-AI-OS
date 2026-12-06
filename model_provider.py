"""Provider-neutral model interface with a fail-closed, local-only Ollama adapter.

This module deliberately supports only a loopback Ollama endpoint. Cloud providers,
credentials, arbitrary URLs, redirects and automatic provider fallback are out of scope.
"""
from __future__ import annotations

import json
import os
import socket
from dataclasses import dataclass
from typing import Callable, Protocol
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

from model_usage_meter import ModelUsageMeter

MAX_REQUEST_BYTES = 200_000
MAX_RESPONSE_BYTES = 2 * 1024 * 1024
ALLOWED_HOSTS = frozenset({"127.0.0.1", "localhost", "::1"})


class ProviderConfigurationError(ValueError):
    """Raised when provider selection or local endpoint configuration is unsafe."""


class ProviderUnavailableError(RuntimeError):
    """Raised when the configured local model service cannot be reached."""


class ProviderResponseError(RuntimeError):
    """Raised when a provider returns an HTTP or response-contract error."""


@dataclass(frozen=True)
class ModelProviderConfig:
    provider: str = "ollama"
    base_url: str = "http://127.0.0.1:11434"
    model: str = "llama3"
    timeout_seconds: float = 120.0

    @classmethod
    def from_env(cls, *, base_url: str | None = None, model: str | None = None,
                 environ: dict[str, str] | None = None) -> "ModelProviderConfig":
        env = os.environ if environ is None else environ
        raw_timeout = env.get("DRDK_MODEL_TIMEOUT_SECONDS", "120")
        try:
            timeout = float(raw_timeout)
        except (TypeError, ValueError) as exc:
            raise ProviderConfigurationError("DRDK_MODEL_TIMEOUT_SECONDS must be numeric.") from exc
        config = cls(
            provider=env.get("DRDK_MODEL_PROVIDER", "ollama").strip().lower(),
            base_url=(base_url if base_url is not None else env.get("OLLAMA_URL", "http://127.0.0.1:11434")).strip(),
            model=(model if model is not None else env.get("OLLAMA_MODEL", "llama3")).strip(),
            timeout_seconds=timeout,
        )
        config.validate()
        return config

    def validate(self) -> None:
        if self.provider != "ollama":
            raise ProviderConfigurationError("Unsupported model provider. Only local Ollama is enabled.")
        if not self.model or len(self.model) > 128 or any(ord(ch) < 32 for ch in self.model):
            raise ProviderConfigurationError("OLLAMA_MODEL must be 1–128 printable characters.")
        if not (1 <= self.timeout_seconds <= 180):
            raise ProviderConfigurationError("Model timeout must be between 1 and 180 seconds.")
        try:
            parsed = urlsplit(self.base_url)
            port = parsed.port
        except ValueError as exc:
            raise ProviderConfigurationError("OLLAMA_URL is invalid.") from exc
        if (parsed.scheme != "http" or parsed.hostname not in ALLOWED_HOSTS
                or parsed.username is not None or parsed.password is not None
                or parsed.query or parsed.fragment or parsed.path not in ("", "/")
                or (port is not None and not 1 <= port <= 65535)):
            raise ProviderConfigurationError(
                "OLLAMA_URL must be an HTTP loopback origin (localhost, 127.0.0.1 or ::1) without credentials, path, query or fragment."
            )


class ModelProvider(Protocol):
    """Provider-neutral contract consumed by Diamond Brain."""

    provider_id: str

    def chat(self, messages: list[dict[str, str]]) -> str: ...
    def list_models(self) -> list[str]: ...


class _NoRedirectHandler(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def _local_transport(request: Request, timeout: float):
    """Open only the configured loopback origin and refuse HTTP redirects."""
    return build_opener(_NoRedirectHandler()).open(request, timeout=timeout)


def _valid_usage_count(value) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and value >= 0


class OllamaProvider:
    """Ollama implementation of the common chat/list-models provider contract."""

    provider_id = "ollama"

    def __init__(self, config: ModelProviderConfig,
                 transport: Callable = _local_transport,
                 usage_meter: ModelUsageMeter | None = None):
        config.validate()
        self.config = config
        self._transport = transport
        self._usage_meter = usage_meter

    def _request_json(self, path: str, *, payload: dict | None = None) -> dict:
        url = self.config.base_url.rstrip("/") + path
        data = None if payload is None else json.dumps(payload, ensure_ascii=False).encode("utf-8")
        headers = {"Accept": "application/json"}
        if data is not None:
            headers["Content-Type"] = "application/json"
        request = Request(url, data=data, headers=headers, method="GET" if data is None else "POST")
        try:
            with self._transport(request, self.config.timeout_seconds) as response:
                raw = response.read(MAX_RESPONSE_BYTES + 1)
            if len(raw) > MAX_RESPONSE_BYTES:
                raise ProviderResponseError("Model provider response exceeded the size limit.")
        except HTTPError as exc:
            raise ProviderResponseError(f"Local model provider returned HTTP {exc.code}.") from exc
        except (URLError, TimeoutError, socket.timeout, OSError) as exc:
            raise ProviderUnavailableError("Local Ollama service is unavailable.") from exc
        try:
            result = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise ProviderResponseError("Local model provider returned invalid JSON.") from exc
        if not isinstance(result, dict):
            raise ProviderResponseError("Local model provider response must be a JSON object.")
        return result

    def chat(self, messages: list[dict[str, str]]) -> str:
        if not isinstance(messages, list) or not messages or len(messages) > 32:
            raise ValueError("messages must contain 1–32 entries.")
        normalized = []
        total = 0
        for item in messages:
            if not isinstance(item, dict) or item.get("role") not in {"system", "user", "assistant"}:
                raise ValueError("Each message must have a supported role and text content.")
            content = item.get("content")
            if not isinstance(content, str) or not content.strip():
                raise ValueError("Each message must have non-empty text content.")
            total += len(content.encode("utf-8"))
            normalized.append({"role": item["role"], "content": content})
        if total > MAX_REQUEST_BYTES:
            raise ValueError("Model request exceeded the size limit.")
        result = self._request_json("/api/chat", payload={
            "model": self.config.model, "stream": False, "messages": normalized
        })
        message = result.get("message")
        content = message.get("content") if isinstance(message, dict) else None
        if not isinstance(content, str) or not content.strip():
            raise ProviderResponseError("Local model provider returned an empty chat response.")
        if self._usage_meter is not None:
            input_tokens = result.get("prompt_eval_count")
            output_tokens = result.get("eval_count")
            if _valid_usage_count(input_tokens) and _valid_usage_count(output_tokens):
                duration_ns = result.get("total_duration")
                if not _valid_usage_count(duration_ns):
                    duration_ns = None
                self._usage_meter.record(
                    provider=self.provider_id,
                    model=self.config.model,
                    input_tokens=input_tokens,
                    output_tokens=output_tokens,
                    duration_ns=duration_ns,
                )
        return content

    def list_models(self) -> list[str]:
        result = self._request_json("/api/tags")
        models = result.get("models")
        if not isinstance(models, list):
            raise ProviderResponseError("Local model provider returned an invalid model list.")
        names = []
        for item in models:
            if not isinstance(item, dict) or not isinstance(item.get("name"), str):
                raise ProviderResponseError("Local model provider returned an invalid model entry.")
            names.append(item["name"])
        return names


def create_model_provider(*, base_url: str | None = None, model: str | None = None,
                          environ: dict[str, str] | None = None,
                          transport: Callable = _local_transport,
                          usage_meter: ModelUsageMeter | None = None) -> ModelProvider:
    """Build the selected adapter; unsupported providers fail closed."""
    config = ModelProviderConfig.from_env(base_url=base_url, model=model, environ=environ)
    if config.provider != "ollama":
        raise ProviderConfigurationError("Unsupported model provider.")
    return OllamaProvider(config, transport=transport, usage_meter=usage_meter)
