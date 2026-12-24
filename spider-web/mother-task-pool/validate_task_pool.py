#!/usr/bin/env python3
"""Validate the permanent Mother Task Pool using only the Python standard library."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parent
POOL_PATH = ROOT / "task-pool.json"
EVENTS_PATH = ROOT / "events.jsonl"
TASK_STATUSES = {
    "QUEUED", "ACTIVE", "BLOCKED", "WAITING_FOR_OWNER",
    "WAITING_FOR_MERGE", "DONE", "CANCELLED",
}
GATE_STATUSES = {"NOT_RUN", "PASS", "FAIL", "BLOCKED", "NOT_VERIFIED"}


def canonical_hash(event: dict[str, Any]) -> str:
    payload = {key: value for key, value in event.items() if key != "event_hash"}
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def validate(pool_path: Path = POOL_PATH, events_path: Path = EVENTS_PATH) -> list[str]:
    errors: list[str] = []
    try:
        pool = json.loads(pool_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        return [f"cannot read task pool: {exc}"]

    if pool.get("schema_version") != "1.0.0":
        errors.append("unsupported schema_version")
    policy = pool.get("mother_pr_policy", {})
    if policy.get("never_merge") is not True:
        errors.append("Mother PR must be marked never_merge=true")
    if policy.get("never_close") is not True:
        errors.append("Mother PR must be marked never_close=true")
    if policy.get("children_branch_from_default") is not True:
        errors.append("Child PRs must branch from the target default branch")

    tasks = pool.get("tasks")
    if not isinstance(tasks, list) or not tasks:
        errors.append("tasks must be a non-empty array")
        tasks = []

    by_id: dict[str, dict[str, Any]] = {}
    for index, task in enumerate(tasks):
        if not isinstance(task, dict):
            errors.append(f"task[{index}] must be an object")
            continue
        task_id = task.get("task_id")
        if not isinstance(task_id, str) or not task_id:
            errors.append(f"task[{index}] has no task_id")
            continue
        if task_id in by_id:
            errors.append(f"duplicate task_id: {task_id}")
        by_id[task_id] = task
        if task.get("status") not in TASK_STATUSES:
            errors.append(f"{task_id}: invalid status")
        if task.get("gate_status") not in GATE_STATUSES:
            errors.append(f"{task_id}: invalid gate_status")
        if not isinstance(task.get("acceptance_criteria"), list) or not task["acceptance_criteria"]:
            errors.append(f"{task_id}: acceptance_criteria must be non-empty")
        if not isinstance(task.get("depends_on"), list):
            errors.append(f"{task_id}: depends_on must be an array")

    for task_id, task in by_id.items():
        for dependency in task.get("depends_on", []):
            if dependency not in by_id:
                errors.append(f"{task_id}: missing dependency {dependency}")
            if dependency == task_id:
                errors.append(f"{task_id}: task cannot depend on itself")
        parent = task.get("parent_task_id")
        if parent is not None and parent not in by_id:
            errors.append(f"{task_id}: missing parent_task_id {parent}")
        if task.get("status") == "DONE":
            if not task.get("evidence_refs"):
                errors.append(f"{task_id}: DONE requires evidence_refs")
            if not task.get("pr_url"):
                errors.append(f"{task_id}: DONE requires pr_url")

    visiting: set[str] = set()
    visited: set[str] = set()

    def visit(task_id: str) -> None:
        if task_id in visiting:
            errors.append(f"dependency cycle detected at {task_id}")
            return
        if task_id in visited or task_id not in by_id:
            return
        visiting.add(task_id)
        for dependency in by_id[task_id].get("depends_on", []):
            visit(dependency)
        visiting.remove(task_id)
        visited.add(task_id)

    for task_id in by_id:
        visit(task_id)

    try:
        lines = [line for line in events_path.read_text(encoding="utf-8").splitlines() if line.strip()]
    except OSError as exc:
        return errors + [f"cannot read event log: {exc}"]

    previous_hash = None
    for expected_sequence, line in enumerate(lines, start=1):
        try:
            event = json.loads(line)
        except json.JSONDecodeError as exc:
            errors.append(f"event line {expected_sequence}: invalid JSON ({exc})")
            continue
        if event.get("sequence") != expected_sequence:
            errors.append(f"event line {expected_sequence}: non-contiguous sequence")
        if event.get("previous_event_hash") != previous_hash:
            errors.append(f"event line {expected_sequence}: previous hash mismatch")
        actual_hash = canonical_hash(event)
        if event.get("event_hash") != actual_hash:
            errors.append(f"event line {expected_sequence}: event hash mismatch")
        previous_hash = event.get("event_hash")

    if not lines:
        errors.append("event log must contain at least one event")
    return errors


if __name__ == "__main__":
    problems = validate()
    if problems:
        for problem in problems:
            print(f"FAIL: {problem}")
        raise SystemExit(1)
    print("PASS: Mother Task Pool structure, dependency graph and event hash chain are valid.")
