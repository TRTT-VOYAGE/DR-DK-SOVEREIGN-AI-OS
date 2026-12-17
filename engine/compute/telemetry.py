"""Redacted, append-only in-memory evidence records for compute decisions."""

from __future__ import annotations

from dataclasses import asdict, dataclass
from math import isfinite
from typing import Any


@dataclass(frozen=True)
class EvidenceRecord:
    event_id: str
    request_id: str
    policy_version: str
    route: str
    status: str
    reason_code: str
    timestamp_utc: str
    latency_ms: int | None = None
    estimated_cost_usd: float = 0.0
    gpu_detected: bool = False
    accelerator_usage_confirmed: bool = False

    def __post_init__(self) -> None:
        for name in ("event_id", "request_id", "policy_version", "route", "status", "reason_code", "timestamp_utc"):
            value = getattr(self, name)
            if not isinstance(value, str) or not value or len(value) > 128:
                raise ValueError(f"{name} must be a non-empty bounded string.")
        if self.latency_ms is not None and (not isinstance(self.latency_ms, int) or self.latency_ms < 0):
            raise ValueError("latency_ms must be a non-negative integer or null.")
        if not isfinite(self.estimated_cost_usd) or self.estimated_cost_usd < 0:
            raise ValueError("estimated_cost_usd must be finite and non-negative.")
        if not isinstance(self.gpu_detected, bool) or not isinstance(self.accelerator_usage_confirmed, bool):
            raise ValueError("accelerator evidence flags must be boolean.")


class EvidenceLedger:
    """In-memory ledger that accepts only the redacted EvidenceRecord contract."""

    def __init__(self) -> None:
        self._records: list[EvidenceRecord] = []

    def append(self, record: EvidenceRecord) -> EvidenceRecord:
        if not isinstance(record, EvidenceRecord):
            raise TypeError("only EvidenceRecord values may be appended.")
        self._records.append(record)
        return record

    @property
    def records(self) -> tuple[EvidenceRecord, ...]:
        return tuple(self._records)

    def export(self) -> list[dict[str, Any]]:
        """Return JSON-compatible metadata; no prompt or response fields exist."""
        return [asdict(record) for record in self._records]
