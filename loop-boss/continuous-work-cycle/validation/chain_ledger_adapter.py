#!/usr/bin/env python3
"""Offline adapter from validated PR-chain checkpoints to the append-only ledger.

No GitHub polling, merge, dispatch, scheduler, hosted persistence or background
execution is performed. Callers must provide the chain record and evidence refs.
"""
import hashlib
import importlib.util
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent


def _load_sibling(name, filename):
    spec = importlib.util.spec_from_file_location(name, HERE / filename)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


_chain = _load_sibling("validate_pr_chain", "validate_pr_chain.py")
_ledger = _load_sibling("evidence_ledger", "evidence_ledger.py")


def _canonical(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def _operation_key(payload):
    digest = hashlib.sha256(_canonical(payload).encode("utf-8")).hexdigest()
    return "chain-checkpoint:" + digest


def sync_chain_to_ledger(path, chain, *, idempotency_key):
    """Persist every started chain stage once; reject invalid or stale chains.

    Exact replays are safe no-ops. A changed payload creates a distinct
    operation; a changed head for an existing chain is rejected and requires
    the caller to perform the explicit recovery/restart workflow.
    """
    problems = _chain.validate_chain(chain)
    if problems:
        raise ValueError("PR chain validation failed: " + "; ".join(problems))
    if not isinstance(idempotency_key, str) or not idempotency_key.strip():
        raise ValueError("idempotency_key must be a non-empty string")

    pr = chain["pr"]
    identity = {
        "chain_id": chain["chain_id"],
        "task_id": chain["task_id"],
        "idempotency_key": idempotency_key,
        "repository": chain["repository"],
        "branch": pr["branch"],
        "head_sha": chain["head_sha"],
    }
    events = _ledger.read_ledger(path)
    if events:
        latest = events[-1]
        for field in ("chain_id", "task_id", "idempotency_key", "repository", "branch"):
            if latest[field] != identity[field]:
                raise ValueError(f"ledger identity mismatch for {field}; refusing cross-chain append")
        if latest["head_sha"] != identity["head_sha"]:
            raise ValueError("head SHA changed; restart required before ledger synchronization")

    by_operation = {event["operation_key"]: event for event in events}
    appended, replayed, skipped = [], [], []
    for stage in chain["stages"]:
        status = stage["status"]
        if status == "NOT_STARTED":
            skipped.append(stage["stage_id"])
            continue
        payload = {
            **identity,
            "stage_id": stage["stage_id"],
            "event_type": "CHECKPOINT",
            "status": "NOT VERIFIED" if status == "NOT_VERIFIED" else status,
            "evidence_refs": list(stage["evidence_refs"]),
        }
        operation_key = _operation_key(payload)
        payload["operation_key"] = operation_key
        prior = by_operation.get(operation_key)
        if prior is not None:
            comparable = {key: prior[key] for key in payload}
            if comparable != payload:
                raise ValueError("operation key collision with different checkpoint payload")
            replayed.append(prior["event_id"])
            continue
        event = _ledger.append_event(path, payload)
        by_operation[operation_key] = event
        appended.append(event["event_id"])

    return {
        "decision": "SYNCED" if appended else "NO_CHANGES",
        "appended_event_ids": appended,
        "replayed_event_ids": replayed,
        "skipped_stage_ids": skipped,
        "ledger_event_count": len(_ledger.read_ledger(path)),
    }


def recover_chain(path, chain, *, idempotency_key, head_sha=None):
    """Delegate exact-identity recovery to the ledger's fail-closed resolver."""
    problems = _chain.validate_chain(chain)
    if problems:
        raise ValueError("PR chain validation failed: " + "; ".join(problems))
    return _ledger.recover(
        path,
        chain_id=chain["chain_id"],
        task_id=chain["task_id"],
        idempotency_key=idempotency_key,
        repository=chain["repository"],
        branch=chain["pr"]["branch"],
        head_sha=head_sha or chain["head_sha"],
    )
