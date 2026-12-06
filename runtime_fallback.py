"""Explicit, fail-closed fallback across pre-approved local Ollama models.

Fallback is opt-in. It never changes provider, host, endpoint or trust boundary.
Only provider-unavailable errors trigger the next explicitly configured model.
"""
from __future__ import annotations

from collections.abc import Callable, Sequence

from model_provider import ModelProvider, ProviderUnavailableError


MAX_FALLBACK_MODELS = 3
MAX_MODEL_LABEL_LENGTH = 128


class RuntimeFallbackConfigurationError(ValueError):
    """Raised when a fallback plan is invalid or exceeds its safety limits."""


class RuntimeFallbackExhaustedError(ProviderUnavailableError):
    """Raised when the primary and all explicitly configured fallbacks are unavailable."""

    def __init__(self, attempted_models: Sequence[str]):
        self.attempted_models = tuple(attempted_models)
        super().__init__(
            "All configured local model attempts were unavailable: "
            + ", ".join(self.attempted_models)
        )


def _validate_model_name(value: str, *, field: str) -> str:
    if not isinstance(value, str):
        raise RuntimeFallbackConfigurationError(f"{field} must be text.")
    if any(ord(char) < 32 or ord(char) == 127 for char in value):
        raise RuntimeFallbackConfigurationError(f"{field} must not contain control characters.")
    value = value.strip()
    if not value or len(value) > MAX_MODEL_LABEL_LENGTH:
        raise RuntimeFallbackConfigurationError(
            f"{field} must contain 1–{MAX_MODEL_LABEL_LENGTH} printable characters."
        )
    return value


class RuntimeFallbackController:
    """Try one primary local model, then only explicitly approved local fallbacks."""

    def __init__(
        self,
        primary_provider: ModelProvider,
        *,
        primary_model: str,
        fallback_models: Sequence[str] = (),
        provider_factory: Callable[[str], ModelProvider],
    ) -> None:
        self._primary_provider = primary_provider
        self._primary_model = _validate_model_name(primary_model, field="primary_model")
        if isinstance(fallback_models, (str, bytes)) or not isinstance(fallback_models, Sequence):
            raise RuntimeFallbackConfigurationError("fallback_models must be a sequence of model names.")
        if len(fallback_models) > MAX_FALLBACK_MODELS:
            raise RuntimeFallbackConfigurationError(
                f"At most {MAX_FALLBACK_MODELS} fallback models may be configured."
            )
        validated = tuple(
            _validate_model_name(model, field=f"fallback_models[{index}]")
            for index, model in enumerate(fallback_models)
        )
        if len(set(validated)) != len(validated):
            raise RuntimeFallbackConfigurationError("Fallback model names must be unique.")
        if self._primary_model in validated:
            raise RuntimeFallbackConfigurationError("The primary model cannot also be a fallback.")
        if not callable(provider_factory):
            raise RuntimeFallbackConfigurationError("provider_factory must be callable.")
        self._fallback_models = validated
        self._provider_factory = provider_factory

    def chat(self, messages: list[dict[str, str]]) -> str:
        """Return the first successful response; retry only on service unavailability."""
        attempted = [self._primary_model]
        try:
            return self._primary_provider.chat(messages)
        except ProviderUnavailableError as exc:
            last_error = exc

        for model in self._fallback_models:
            attempted.append(model)
            provider = self._provider_factory(model)
            try:
                return provider.chat(messages)
            except ProviderUnavailableError as exc:
                last_error = exc

        if len(attempted) == 1:
            raise last_error
        raise RuntimeFallbackExhaustedError(attempted) from last_error
