#!/usr/bin/env python3
"""Append-only JSONL ledger with secret-safe field redaction."""

from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from pathlib import Path

SECRET_KEYS = re.compile(r"(?:token|secret|password|passphrase|cookie|api[_-]?key|authorization)", re.I)


def utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def redact(value):
    if isinstance(value, dict):
        return {key: ("[REDACTED]" if SECRET_KEYS.search(str(key)) else redact(item)) for key, item in value.items()}
    if isinstance(value, list):
        return [redact(item) for item in value]
    return value


def append_event(ledger_path: str | Path, event: dict) -> dict:
    path = Path(ledger_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    record = dict(redact(event))
    record.setdefault("timestamp", utc_now())
    with path.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(record, ensure_ascii=False, sort_keys=True) + "\n")
    return record
