"""Redacted compute evidence ledgers: in-memory and durable local SQLite."""

from __future__ import annotations

import os
import sqlite3
from dataclasses import asdict, dataclass
from math import isfinite
from pathlib import Path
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


class SQLiteEvidenceLedger:
    """Durable, local-only SQLite ledger with a fixed metadata-only schema.

    The caller chooses the database path explicitly. The API exposes append/read
    operations only; SQLite triggers reject UPDATE and DELETE statements. This is
    tamper-resistant application behavior, not protection against an OS-level
    administrator deleting or replacing the database file.
    """

    def __init__(self, database_path: str | os.PathLike[str]) -> None:
        raw_path = os.fspath(database_path)
        if not raw_path or raw_path == ":memory:":
            raise ValueError("a durable filesystem database path is required.")
        self.database_path = Path(raw_path).expanduser()
        self.database_path.parent.mkdir(parents=True, exist_ok=True)
        self._connection = sqlite3.connect(self.database_path)
        self._connection.row_factory = sqlite3.Row
        self._connection.execute("PRAGMA journal_mode=WAL")
        self._connection.execute("""
            CREATE TABLE IF NOT EXISTS compute_evidence (
                event_id TEXT PRIMARY KEY,
                request_id TEXT NOT NULL,
                policy_version TEXT NOT NULL,
                route TEXT NOT NULL,
                status TEXT NOT NULL,
                reason_code TEXT NOT NULL,
                timestamp_utc TEXT NOT NULL,
                latency_ms INTEGER,
                estimated_cost_usd REAL NOT NULL,
                gpu_detected INTEGER NOT NULL CHECK (gpu_detected IN (0, 1)),
                accelerator_usage_confirmed INTEGER NOT NULL
                    CHECK (accelerator_usage_confirmed IN (0, 1))
            )
        """)
        self._connection.executescript("""
            CREATE TRIGGER IF NOT EXISTS compute_evidence_no_update
            BEFORE UPDATE ON compute_evidence
            BEGIN
                SELECT RAISE(ABORT, 'compute evidence is append-only');
            END;
            CREATE TRIGGER IF NOT EXISTS compute_evidence_no_delete
            BEFORE DELETE ON compute_evidence
            BEGIN
                SELECT RAISE(ABORT, 'compute evidence is append-only');
            END;
        """)
        self._connection.commit()
        try:
            self.database_path.chmod(0o600)
        except OSError:
            # Permission hardening is best-effort on platforms without POSIX modes.
            pass

    def append(self, record: EvidenceRecord) -> EvidenceRecord:
        if not isinstance(record, EvidenceRecord):
            raise TypeError("only EvidenceRecord values may be appended.")
        self._connection.execute(
            """INSERT INTO compute_evidence (
                event_id, request_id, policy_version, route, status, reason_code,
                timestamp_utc, latency_ms, estimated_cost_usd, gpu_detected,
                accelerator_usage_confirmed
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                record.event_id, record.request_id, record.policy_version,
                record.route, record.status, record.reason_code,
                record.timestamp_utc, record.latency_ms, record.estimated_cost_usd,
                int(record.gpu_detected), int(record.accelerator_usage_confirmed),
            ),
        )
        self._connection.commit()
        return record

    @property
    def records(self) -> tuple[EvidenceRecord, ...]:
        rows = self._connection.execute(
            "SELECT * FROM compute_evidence ORDER BY rowid ASC"
        ).fetchall()
        return tuple(
            EvidenceRecord(
                event_id=row["event_id"],
                request_id=row["request_id"],
                policy_version=row["policy_version"],
                route=row["route"],
                status=row["status"],
                reason_code=row["reason_code"],
                timestamp_utc=row["timestamp_utc"],
                latency_ms=row["latency_ms"],
                estimated_cost_usd=row["estimated_cost_usd"],
                gpu_detected=bool(row["gpu_detected"]),
                accelerator_usage_confirmed=bool(row["accelerator_usage_confirmed"]),
            )
            for row in rows
        )

    def export(self) -> list[dict[str, Any]]:
        return [asdict(record) for record in self.records]

    def close(self) -> None:
        self._connection.close()

    def __enter__(self) -> "SQLiteEvidenceLedger":
        return self

    def __exit__(self, exc_type, exc, traceback) -> None:
        self.close()
