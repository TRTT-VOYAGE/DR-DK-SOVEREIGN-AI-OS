"""Bounded, privacy-preserving in-process model usage aggregation.

Only provider/model labels and numeric usage counters are retained. Prompts,
responses, user identifiers, request IDs and credentials are never accepted.
"""
from __future__ import annotations

from threading import Lock

MAX_SAFE_INTEGER = (2 ** 53) - 1


class UsageMeterError(ValueError):
    """Raised when a usage sample is invalid or cannot be safely aggregated."""


def _label(value: str, name: str, limit: int) -> str:
    if not isinstance(value, str):
        raise UsageMeterError(f"{name} must be text.")
    if any(ord(char) < 32 for char in value):
        raise UsageMeterError(f"{name} must not contain control characters.")
    value = value.strip()
    if not value or len(value) > limit:
        raise UsageMeterError(f"{name} must contain 1–{limit} printable characters.")
    return value


def _counter(value: int, name: str) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or not 0 <= value <= MAX_SAFE_INTEGER:
        raise UsageMeterError(f"{name} must be a non-negative safe integer.")
    return value


def _add(left: int, right: int, name: str) -> int:
    if left > MAX_SAFE_INTEGER - right:
        raise UsageMeterError(f"{name} would exceed the safe integer limit.")
    return left + right


class ModelUsageMeter:
    """Aggregate model usage in memory with bounded provider/model cardinality."""

    def __init__(self, *, max_series: int = 64):
        if isinstance(max_series, bool) or not isinstance(max_series, int) or not 1 <= max_series <= 256:
            raise UsageMeterError("max_series must be an integer from 1 to 256.")
        self._max_series = max_series
        self._lock = Lock()
        self._series: dict[tuple[str, str], dict[str, int]] = {}
        self._request_count = 0

    def record(
        self,
        *,
        provider: str,
        model: str,
        input_tokens: int,
        output_tokens: int,
        duration_ns: int | None = None,
    ) -> None:
        provider_label = _label(provider, "provider", 64)
        model_label = _label(model, "model", 128)
        input_count = _counter(input_tokens, "input_tokens")
        output_count = _counter(output_tokens, "output_tokens")
        duration = None if duration_ns is None else _counter(duration_ns, "duration_ns")
        total_count = _add(input_count, output_count, "total_tokens")
        key = (provider_label, model_label)

        with self._lock:
            current = self._series.get(key)
            if current is None:
                if len(self._series) >= self._max_series:
                    raise UsageMeterError("Usage meter series capacity reached.")
                current = {"requests": 0, "input_tokens": 0, "output_tokens": 0,
                           "total_tokens": 0, "duration_ns": 0}
            new_request_count = _add(self._request_count, 1, "request_count")
            updated = {
                "requests": _add(current["requests"], 1, "requests"),
                "input_tokens": _add(current["input_tokens"], input_count, "input_tokens"),
                "output_tokens": _add(current["output_tokens"], output_count, "output_tokens"),
                "total_tokens": _add(current["total_tokens"], total_count, "total_tokens"),
                "duration_ns": _add(current["duration_ns"], duration or 0, "duration_ns"),
            }
            self._series[key] = updated
            self._request_count = new_request_count

    def snapshot(self) -> dict:
        """Return a detached aggregate snapshot; no prompt or response data exists here."""
        with self._lock:
            rows = [
                {"provider": provider, "model": model, **counters}
                for (provider, model), counters in sorted(self._series.items())
            ]
            totals = {"input_tokens": 0, "output_tokens": 0,
                      "total_tokens": 0, "duration_ns": 0}
            for row in rows:
                for key in totals:
                    totals[key] = _add(totals[key], row[key], key)
            return {
                "schema_version": 1,
                "storage": "process_memory_only",
                "request_count": self._request_count,
                **totals,
                "series": rows,
                "prompt_content_stored": False,
                "response_content_stored": False,
                "user_identifiers_stored": False,
                "cost_estimation": "unavailable_without_explicit_provider_pricing",
            }
