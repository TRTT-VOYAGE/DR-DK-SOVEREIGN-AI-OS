#!/usr/bin/env python3
"""Append-only, hash-linked evidence ledger and fail-closed recovery helper.

This module is local/offline. It does not poll GitHub, dispatch tasks, merge PRs,
or run in the background. Callers must supply verified evidence references.
"""
import hashlib
import json
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path

VALID_STATUSES = {
    "PASS", "IN_PROGRESS", "FAIL", "NOT TESTED", "NOT VERIFIED", "BLOCKED", "TODO",
    "HOLD", "WAITING FOR OWNER", "WAITING_FOR_PLATFORM",
}
VALID_EVENT_TYPES = {"CHECKPOINT", "SUPERSEDE"}
SHA_RE = __import__("re").compile(r"^[0-9a-f]{40}$")
REQUIRED = {
    "event_id", "sequence", "chain_id", "task_id", "idempotency_key",
    "operation_key", "repository", "branch", "head_sha", "stage_id",
    "event_type", "status", "evidence_refs", "recorded_at",
    "supersedes_event_id", "previous_event_hash", "event_hash",
}


def _canonical(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def _digest(event):
    body = {key: value for key, value in event.items() if key != "event_hash"}
    return hashlib.sha256(_canonical(body).encode("utf-8")).hexdigest()


def validate_events(events):
    errors = []
    if not isinstance(events, list):
        return ["ledger must be a list of event objects"]
    seen_ids, seen_operations, by_id = set(), set(), {}
    previous_hash = None
    identity = None
    for index, event in enumerate(events, start=1):
        prefix = f"event {index}"
        if not isinstance(event, dict):
            errors.append(f"{prefix}: must be an object")
            continue
        missing = REQUIRED - set(event)
        if missing:
            errors.append(f"{prefix}: missing fields: {', '.join(sorted(missing))}")
            continue
        unexpected = set(event) - REQUIRED
        if unexpected:
            errors.append(f"{prefix}: unexpected fields: {', '.join(sorted(unexpected))}")
        if event["sequence"] != index:
            errors.append(f"{prefix}: sequence must be contiguous")
        if not isinstance(event["event_id"], str) or not event["event_id"]:
            errors.append(f"{prefix}: event_id must be non-empty")
        elif event["event_id"] in seen_ids:
            errors.append(f"{prefix}: duplicate event_id")
        else:
            seen_ids.add(event["event_id"])
        if not isinstance(event["operation_key"], str) or not event["operation_key"]:
            errors.append(f"{prefix}: operation_key must be non-empty")
        elif event["operation_key"] in seen_operations:
            errors.append(f"{prefix}: duplicate operation_key (replay)")
        else:
            seen_operations.add(event["operation_key"])
        for field in ("chain_id", "task_id", "idempotency_key", "repository", "branch", "stage_id"):
            if not isinstance(event[field], str) or not event[field].strip():
                errors.append(f"{prefix}: {field} must be a non-empty string")
        if isinstance(event["repository"], str) and not __import__("re").fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", event["repository"]):
            errors.append(f"{prefix}: repository must be owner/name")
        if not isinstance(event["head_sha"], str) or not SHA_RE.fullmatch(event["head_sha"]):
            errors.append(f"{prefix}: head_sha must be a 40-character lowercase SHA")
        if not isinstance(event["event_type"], str) or event["event_type"] not in VALID_EVENT_TYPES:
            errors.append(f"{prefix}: invalid event_type")
        if not isinstance(event["status"], str) or event["status"] not in VALID_STATUSES:
            errors.append(f"{prefix}: invalid status")
        refs = event["evidence_refs"]
        if not isinstance(refs, list) or any(not isinstance(ref, str) or not ref.strip() for ref in (refs if isinstance(refs, list) else [])):
            errors.append(f"{prefix}: evidence_refs must contain non-empty strings")
        elif event["status"] == "PASS" and not refs:
            errors.append(f"{prefix}: PASS requires at least one evidence reference")
        if not isinstance(event["recorded_at"], str) or not event["recorded_at"].endswith("Z"):
            errors.append(f"{prefix}: recorded_at must be an ISO-8601 UTC timestamp ending in Z")
        if event["previous_event_hash"] != previous_hash:
            errors.append(f"{prefix}: previous_event_hash does not match the prior event")
        if not isinstance(event["event_hash"], str) or event["event_hash"] != _digest(event):
            errors.append(f"{prefix}: event_hash mismatch (tampering or corruption)")
        current_identity = (event["chain_id"], event["task_id"], event["idempotency_key"], event["repository"], event["branch"])
        if identity is None:
            identity = current_identity
        elif current_identity != identity:
            errors.append(f"{prefix}: ledger identity changed within one task chain")
        supersedes = event["supersedes_event_id"]
        if event["event_type"] == "CHECKPOINT" and supersedes is not None:
            errors.append(f"{prefix}: CHECKPOINT cannot supersede another event")
        if event["event_type"] == "SUPERSEDE":
            if not isinstance(supersedes, str) or supersedes not in by_id:
                errors.append(f"{prefix}: SUPERSEDE must reference an earlier event")
            elif by_id[supersedes]["task_id"] != event["task_id"]:
                errors.append(f"{prefix}: SUPERSEDE target must belong to the same task")
        elif supersedes is not None:
            errors.append(f"{prefix}: supersedes_event_id must be null for CHECKPOINT")
        if isinstance(event["event_id"], str):
            by_id[event["event_id"]] = event
        previous_hash = event["event_hash"]
    return errors


def read_ledger(path):
    path = Path(path)
    if not path.exists():
        return []
    events = []
    with path.open(encoding="utf-8") as handle:
        for line_number, line in enumerate(handle, start=1):
            if not line.strip():
                raise ValueError(f"blank ledger line at {line_number}; append-only log is corrupt")
            try:
                events.append(json.loads(line))
            except json.JSONDecodeError as exc:
                raise ValueError(f"invalid JSON at ledger line {line_number}: {exc}") from exc
    problems = validate_events(events)
    if problems:
        raise ValueError("ledger validation failed: " + "; ".join(problems))
    return events


def append_event(path, payload):
    """Append one checkpoint/supersede event; never rewrites existing records."""
    path = Path(path)
    events = read_ledger(path)
    if not isinstance(payload, dict):
        raise ValueError("event payload must be an object")
    required_payload = {
        "chain_id", "task_id", "idempotency_key", "operation_key",
        "repository", "branch", "head_sha", "stage_id", "event_type",
        "status", "evidence_refs",
    }
    missing = required_payload - set(payload)
    if missing:
        raise ValueError("missing payload fields: " + ", ".join(sorted(missing)))
    allowed_payload = required_payload | {"supersedes_event_id"}
    unexpected = set(payload) - allowed_payload
    if unexpected:
        raise ValueError("unexpected/reserved payload fields: " + ", ".join(sorted(unexpected)))
    if any(item["operation_key"] == payload["operation_key"] for item in events):
        raise ValueError("duplicate operation_key; replay rejected")
    event = {
        "event_id": str(uuid.uuid4()),
        "sequence": len(events) + 1,
        **payload,
        "recorded_at": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "supersedes_event_id": payload.get("supersedes_event_id"),
        "previous_event_hash": events[-1]["event_hash"] if events else None,
    }
    event["event_hash"] = _digest(event)
    problems = validate_events(events + [event])
    if problems:
        raise ValueError("event rejected: " + "; ".join(problems))
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8", newline="\n") as handle:
        handle.write(_canonical(event) + "\n")
        handle.flush()
        import os
        os.fsync(handle.fileno())
    return event


def recover(path, *, chain_id, task_id, idempotency_key, repository, branch, head_sha):
    """Return a fail-closed recovery decision for an exact task/head identity."""
    events = read_ledger(path)
    if not events:
        return {"decision": "NO_CHECKPOINT", "reason": "ledger has no verified checkpoint"}
    latest = events[-1]
    expected = (chain_id, task_id, idempotency_key, repository, branch)
    actual = tuple(latest[key] for key in ("chain_id", "task_id", "idempotency_key", "repository", "branch"))
    if actual != expected:
        return {"decision": "BLOCKED", "reason": "task identity does not match latest checkpoint"}
    if latest["head_sha"] != head_sha:
        return {"decision": "RESTART_REQUIRED", "reason": "head SHA changed; prior checkpoint is stale"}
    if latest["status"] in {"FAIL", "BLOCKED", "HOLD", "WAITING FOR OWNER", "WAITING_FOR_PLATFORM"}:
        return {"decision": "BLOCKED", "reason": f"latest checkpoint status is {latest['status']}"}
    if latest["status"] in {"NOT VERIFIED", "NOT TESTED", "TODO"}:
        return {"decision": "REVALIDATE", "reason": f"latest checkpoint status is {latest['status']}"}
    return {
        "decision": "RESUME_FROM_NEXT_STAGE",
        "reason": "latest checkpoint is valid for the exact task, repository, branch and head SHA",
        "last_verified_stage": latest["stage_id"],
        "event_id": latest["event_id"],
        "event_hash": latest["event_hash"],
    }


def validate_file(path):
    try:
        read_ledger(path)
    except (OSError, ValueError) as exc:
        return [str(exc)]
    return []


if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / "examples" / "evidence-ledger.jsonl"
    errors = validate_file(target)
    if errors:
        print("EVIDENCE LEDGER VALIDATION: FAIL")
        for error in errors:
            print(f"- {error}")
        raise SystemExit(1)
    print("EVIDENCE LEDGER VALIDATION: PASS")
    print("Append-only sequence, unique operation keys, hash chain and event identity validated.")
