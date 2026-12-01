"""Standard-library validator for the DR-DK KING's Trigger durable task record."""
from __future__ import annotations

import json
import re
import sys
from datetime import datetime
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
SCHEMA = ROOT / "schemas" / "kings-trigger-task.schema.json"
EXAMPLE = ROOT / "examples" / "kings-trigger-task.v1.json"
STATUSES = {
    "proposed", "queued", "in_progress", "checkpoint_pending",
    "waiting_for_owner", "blocked", "pr_open", "completed", "cancelled",
}
TRANSITIONS = {
    "proposed": {"queued", "cancelled"},
    "queued": {"in_progress", "blocked", "cancelled"},
    "in_progress": {"checkpoint_pending", "waiting_for_owner", "blocked", "pr_open", "cancelled"},
    "checkpoint_pending": {"in_progress", "waiting_for_owner", "blocked", "pr_open", "cancelled"},
    "waiting_for_owner": {"in_progress", "pr_open", "completed", "cancelled"},
    "blocked": {"queued", "in_progress", "cancelled"},
    "pr_open": {"in_progress", "waiting_for_owner", "completed", "blocked"},
    "completed": set(),
    "cancelled": set(),
}
PROTECTED = {
    "merge", "delete", "force_push", "production_deploy", "live_publish",
    "telegram_publish", "dns_change", "security_change", "account_change",
}


def load_json(path: Path) -> dict[str, Any]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError(f"{path.name} must contain a JSON object")
    return value


def valid_datetime(value: Any) -> bool:
    if not isinstance(value, str):
        return False
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return parsed.tzinfo is not None
    except ValueError:
        return False


def validate_schema() -> list[str]:
    errors: list[str] = []
    try:
        schema = load_json(SCHEMA)
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        return [f"schema cannot be loaded: {exc}"]
    if schema.get("$schema") != "https://json-schema.org/draft/2020-12/schema":
        errors.append("schema must declare JSON Schema Draft 2020-12")
    if schema.get("additionalProperties") is not False:
        errors.append("schema must reject unknown top-level properties")
    required = schema.get("required", [])
    properties = schema.get("properties", {})
    if not isinstance(required, list) or not isinstance(properties, dict) or not set(required).issubset(properties):
        errors.append("schema required/properties declarations are inconsistent")
    if schema.get("properties", {}).get("repository", {}).get("const") != "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS":
        errors.append("schema must lock the task to the OS-AI repository")
    return errors


def validate_record(record: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    required = {
        "schema_version", "task_id", "title", "owner_brief", "repository",
        "allowed_paths", "trigger", "status", "idempotency_key", "created_at",
        "updated_at", "risk_tier", "required_approval", "approval_status",
        "completed_steps", "next_step", "acceptance_checks", "checkpoint",
    }
    optional = {
        "macro_stage", "trigger_id", "approval_evidence", "branch", "head_sha",
        "commit_urls", "pr_url",
    }
    errors.extend(f"missing required field: {key}" for key in sorted(required - record.keys()))
    errors.extend(f"unexpected field: {key}" for key in sorted(record.keys() - required - optional))
    if record.get("schema_version") != "1.0":
        errors.append("unsupported schema_version")
    if not isinstance(record.get("task_id"), str) or not re.fullmatch(r"DRDK-[0-9]{8}-[A-Z0-9-]{3,48}", record["task_id"]):
        errors.append("task_id must use the DRDK-YYYYMMDD-... format")
    if record.get("repository") != "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS":
        errors.append("repository is outside the authorized OS-AI scope")
    if record.get("trigger") not in {"START", "NEXT_STEP", "VERIFY", "OWNER_REVIEW", "APPROVE_RELEASE", "CANCEL"}:
        errors.append("unsupported trigger")
    if record.get("status") not in STATUSES:
        errors.append("unsupported task status")
    if not isinstance(record.get("idempotency_key"), str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._:-]{7,127}", record["idempotency_key"]):
        errors.append("idempotency_key must be 8-128 safe characters")
    for field in ("created_at", "updated_at"):
        if not valid_datetime(record.get(field)):
            errors.append(f"{field} must be an ISO-8601 timestamp with timezone")
    if record.get("risk_tier") not in {"low", "moderate", "high"}:
        errors.append("invalid risk_tier")
    approvals = record.get("required_approval")
    if not isinstance(approvals, list) or any(item not in PROTECTED for item in approvals) or len(approvals) != len(set(approvals)):
        errors.append("required_approval must be a unique list of protected actions")
    if record.get("risk_tier") == "high" and not approvals:
        errors.append("high-risk tasks must declare at least one required approval")
    if record.get("approval_status") not in {"not_required", "pending", "approved", "rejected"}:
        errors.append("invalid approval_status")
    if approvals and record.get("approval_status") == "not_required":
        errors.append("protected actions cannot have approval_status=not_required")
    if record.get("approval_status") == "approved":
        evidence = record.get("approval_evidence")
        if not isinstance(evidence, str) or not evidence.startswith("https://"):
            errors.append("approved state requires HTTPS approval_evidence")
    if not isinstance(record.get("allowed_paths"), list) or not record["allowed_paths"] or any(not isinstance(p, str) or not p.strip() or p.startswith("/") or ".." in Path(p).parts for p in record["allowed_paths"]):
        errors.append("allowed_paths must be non-empty safe repository-relative paths")
    for field in ("completed_steps",):
        if not isinstance(record.get(field), list) or any(not isinstance(x, str) or not x.strip() for x in record[field]):
            errors.append(f"{field} must be an array of non-empty strings")
    if record.get("next_step") is not None and not isinstance(record.get("next_step"), str):
        errors.append("next_step must be a string or null")
    if "branch" in record and record["branch"] is not None and (not isinstance(record["branch"], str) or not record["branch"].startswith("feature/")):
        errors.append("branch must be null or use feature/ prefix")
    if "head_sha" in record and record["head_sha"] is not None and (not isinstance(record["head_sha"], str) or not re.fullmatch(r"[0-9a-f]{40}", record["head_sha"])):
        errors.append("head_sha must be null or a full lowercase Git SHA")
    if record.get("status") == "pr_open":
        if not record.get("branch") or not record.get("head_sha") or not isinstance(record.get("pr_url"), str) or not record["pr_url"].startswith("https://github.com/TRTT-VOYAGE/"):
            errors.append("pr_open requires a feature branch, full head SHA and first-party PR URL")
    checks = record.get("acceptance_checks")
    if not isinstance(checks, list) or not checks:
        errors.append("acceptance_checks must be a non-empty array")
    else:
        ids = []
        for check in checks:
            if not isinstance(check, dict) or set(check) - {"id", "description", "status", "evidence"} or not {"id", "description", "status"}.issubset(check):
                errors.append("each acceptance check must have only id, description, status and optional evidence")
                continue
            ids.append(check.get("id"))
            if not isinstance(check.get("description"), str) or not check["description"].strip() or check.get("status") not in {"pending", "passed", "failed", "not_tested"}:
                errors.append("acceptance check description/status is invalid")
        if len(ids) != len(set(ids)):
            errors.append("acceptance check IDs must be unique")
    checkpoint = record.get("checkpoint")
    required_checkpoint = {"sequence", "summary", "tests_run", "tests_not_run", "read_back_status", "recorded_at"}
    if not isinstance(checkpoint, dict) or set(checkpoint) != required_checkpoint:
        errors.append("checkpoint must contain exactly the required checkpoint fields")
    else:
        if type(checkpoint["sequence"]) is not int or checkpoint["sequence"] < 0:
            errors.append("checkpoint sequence must be a non-negative integer")
        if not isinstance(checkpoint["summary"], str) or not checkpoint["summary"].strip():
            errors.append("checkpoint summary is required")
        if not isinstance(checkpoint["tests_run"], list) or not isinstance(checkpoint["tests_not_run"], list):
            errors.append("checkpoint test evidence must use arrays")
        if checkpoint["read_back_status"] not in {"not_tested", "passed", "failed", "partial"}:
            errors.append("invalid checkpoint read_back_status")
        if not valid_datetime(checkpoint["recorded_at"]):
            errors.append("checkpoint recorded_at must include a timezone")
    return errors


def validate_transition(previous: str, following: str) -> list[str]:
    if previous not in TRANSITIONS:
        return [f"unknown previous status: {previous}"]
    if following not in TRANSITIONS:
        return [f"unknown next status: {following}"]
    if following not in TRANSITIONS[previous]:
        return [f"invalid lifecycle transition: {previous} -> {following}"]
    return []


def validate_all() -> list[str]:
    errors = validate_schema()
    try:
        errors.extend(validate_record(load_json(EXAMPLE)))
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        errors.append(f"example record cannot be loaded: {exc}")
    return errors


if __name__ == "__main__":
    problems = validate_all()
    if problems:
        print("\n".join(f"FAIL: {problem}" for problem in problems))
        sys.exit(1)
    print("PASS: KING's Trigger schema, example record and governance invariants validated.")
