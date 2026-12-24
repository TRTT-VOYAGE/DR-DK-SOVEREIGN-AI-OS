#!/usr/bin/env python3
"""Fail-closed validation for manual Four-Pillar recovery exercise records."""
from __future__ import annotations

import json
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent
RECORD_PATH = ROOT / "recovery-exercise.example.json"
PLAYBOOK_PATH = ROOT / "recovery-playbook.json"
EXPECTED_REPOSITORY = "TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE"
EXPECTED_PLAYBOOK_ID = "TRTT-LOOP-BOSS-FOUR-PILLAR-MANUAL-RECOVERY-001"
EXPECTED_PLAYBOOK_MERGE = "9481512f08ba652497e76c878c57f737ce425a38"
CHECKPOINT_FIELDS = {"task_id", "repository", "branch", "head_sha", "evidence_ref", "verified_at"}
STATUSES = {"NOT_RUN", "PASS", "FAIL", "BLOCKED", "NOT_VERIFIED"}


def validate(record, playbook):
    errors = []
    if not isinstance(record, dict) or not isinstance(playbook, dict):
        return ["record and playbook must be JSON objects"]

    if record.get("schema_version") != "1.0.0":
        errors.append("unsupported exercise record schema")
    if not isinstance(record.get("record_id"), str) or not record["record_id"].strip():
        errors.append("record_id is required")
    if not re.fullmatch(r"DKLP-[0-9]{4}", str(record.get("task_id", ""))):
        errors.append("task_id must be a stable DKLP identifier")
    if record.get("repository") != EXPECTED_REPOSITORY:
        errors.append("repository identity mismatch")
    if record.get("playbook_id") != EXPECTED_PLAYBOOK_ID:
        errors.append("playbook identity mismatch")
    if record.get("playbook_merge_commit") != EXPECTED_PLAYBOOK_MERGE:
        errors.append("playbook merge provenance mismatch")
    if record.get("mode") != "MANUAL_ONLY":
        errors.append("exercise mode must remain MANUAL_ONLY")
    if record.get("exercise_status") not in STATUSES:
        errors.append("invalid exercise_status")
    if not isinstance(record.get("recorded_by_role"), str) or not record["recorded_by_role"].strip():
        errors.append("recorded_by_role is required")

    try:
        date.fromisoformat(record.get("observed_on", ""))
    except (TypeError, ValueError):
        errors.append("observed_on must be an ISO date")

    scenarios = playbook.get("failure_scenarios", [])
    by_id = {
        item.get("scenario_id"): item
        for item in scenarios
        if isinstance(item, dict) and isinstance(item.get("scenario_id"), str)
    }
    scenario = by_id.get(record.get("scenario_id"))
    if scenario is None:
        errors.append("scenario_id must exist in the approved manual recovery playbook")
        expected_route = None
    else:
        expected_route = scenario.get("route")
        if record.get("expected_route") != expected_route:
            errors.append("expected_route must exactly match the approved playbook route")

    checkpoint = record.get("checkpoint")
    if not isinstance(checkpoint, dict) or set(checkpoint) != CHECKPOINT_FIELDS:
        errors.append("checkpoint must contain exactly the six required identity/evidence fields")
        checkpoint = {}
    checkpoint_complete = all(
        isinstance(checkpoint.get(key), str) and checkpoint[key].strip()
        for key in CHECKPOINT_FIELDS
    )
    if checkpoint.get("head_sha") is not None and not re.fullmatch(r"[a-f0-9]{40}", str(checkpoint["head_sha"])):
        errors.append("checkpoint head_sha must be a 40-character lowercase commit SHA")
    if checkpoint.get("repository") is not None and checkpoint["repository"] != EXPECTED_REPOSITORY:
        errors.append("checkpoint repository identity mismatch")

    refs = record.get("evidence_refs")
    if not isinstance(refs, list) or any(not isinstance(ref, str) or not ref.strip() for ref in refs):
        errors.append("evidence_refs must be an array of non-empty strings")
        refs = []
    if len(refs) != len(set(refs)):
        errors.append("evidence_refs must be unique")

    owner_gate = record.get("owner_gate")
    if not isinstance(owner_gate, dict) or set(owner_gate) != {"status", "evidence_ref"}:
        errors.append("owner_gate must contain status and evidence_ref")
        owner_gate = {}
    if owner_gate.get("status") not in {"NOT_REQUESTED", "PENDING", "APPROVED", "REJECTED"}:
        errors.append("invalid owner_gate status")

    safety = record.get("safety")
    if not isinstance(safety, dict):
        errors.append("safety must be an object")
        safety = {}
    if safety.get("automatic_failover") is not False:
        errors.append("automatic_failover must remain false")
    if safety.get("automatic_resume") is not False:
        errors.append("automatic_resume must remain false")
    if safety.get("runtime") != "NOT_IMPLEMENTED":
        errors.append("runtime must remain NOT_IMPLEMENTED")
    if record.get("resume_authorized") is not False:
        errors.append("exercise evidence must never authorize recovery resume")

    status = record.get("exercise_status")
    observed_route = record.get("observed_route")
    if status == "NOT_RUN":
        if observed_route is not None or refs:
            errors.append("NOT_RUN records cannot claim an observed route or evidence")
        if owner_gate.get("status") != "NOT_REQUESTED":
            errors.append("NOT_RUN records must keep owner_gate NOT_REQUESTED")
    elif status == "PASS":
        if not checkpoint_complete:
            errors.append("PASS requires a complete task/repository/branch/head/evidence checkpoint")
        if not refs:
            errors.append("PASS requires evidence_refs")
        if owner_gate.get("status") != "APPROVED" or not owner_gate.get("evidence_ref"):
            errors.append("PASS requires an evidenced Owner gate")
        if observed_route != expected_route:
            errors.append("PASS requires the observed route to match the approved route")
    elif status == "FAIL":
        if not checkpoint_complete or not refs:
            errors.append("FAIL requires a complete checkpoint and evidence_refs")
        if not isinstance(observed_route, list):
            errors.append("FAIL requires the observed route, including an empty route when none was traversed")
    elif status in {"BLOCKED", "NOT_VERIFIED"}:
        if not isinstance(record.get("hold_reason"), str) or not record["hold_reason"].strip():
            errors.append(f"{status} requires a non-empty hold_reason")
        if record.get("resume_authorized") is not False:
            errors.append(f"{status} cannot authorize resume")

    return errors


def main():
    record = json.loads(RECORD_PATH.read_text(encoding="utf-8"))
    playbook = json.loads(PLAYBOOK_PATH.read_text(encoding="utf-8"))
    errors = validate(record, playbook)
    if errors:
        print("RECOVERY EXERCISE EVIDENCE: FAIL")
        print("\n".join("- " + item for item in errors))
        raise SystemExit(1)
    print("RECOVERY EXERCISE EVIDENCE: PASS")
    print("The example is a NOT_RUN template; no exercise or runtime recovery is claimed.")


if __name__ == "__main__":
    main()
