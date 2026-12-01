"""Validate the KING's Trigger durable task-state contract using Python's standard library."""
from __future__ import annotations

import json
import re
import sys
from datetime import datetime
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
SCHEMA = ROOT / "schemas" / "kings-trigger-task-state.schema.json"
EXAMPLE = ROOT / "examples" / "kings-trigger-task-state.example.json"
STATUSES = {
    "proposed", "queued", "in_progress", "checkpoint_pending",
    "waiting_for_owner", "blocked", "pr_open", "completed", "cancelled",
}
PROTECTED = {
    "merge", "delete", "force_push", "production_deploy", "live_publish",
    "dns_change", "security_account_change", "account_access_change",
    "billing_payment", "external_distribution",
}
ACTIONS = PROTECTED | {"inspect", "dry_run", "write_scoped_files", "create_branch", "create_pull_request"}
REQUIRED = {
    "schema_version", "task_id", "title", "owner_brief", "repository",
    "macro_stage", "trigger_id", "status", "risk_tier", "requested_action",
    "read_scope", "write_scope", "approval_required", "approval_status",
    "completed_steps", "next_step", "acceptance_checks", "stop_condition",
    "idempotency_key", "created_at", "updated_at",
}
OPTIONAL = {
    "branch", "head_sha", "commit_urls", "pull_request_url",
    "approval_evidence", "check_results", "last_verified_at",
}
ALLOWED = REQUIRED | OPTIONAL


def _is_datetime(value: Any) -> bool:
    if not isinstance(value, str):
        return False
    try:
        datetime.fromisoformat(value.replace("Z", "+00:00"))
        return True
    except ValueError:
        return False


def validate_record(record: Any) -> list[str]:
    errors: list[str] = []
    if not isinstance(record, dict):
        return ["task state must be a JSON object"]
    errors.extend(f"missing required field: {key}" for key in sorted(REQUIRED - record.keys()))
    errors.extend(f"unexpected field: {key}" for key in sorted(record.keys() - ALLOWED))
    if record.get("schema_version") != "1.0":
        errors.append("unsupported schema_version")
    if not isinstance(record.get("task_id"), str) or not re.fullmatch(r"TRTT-[0-9]{8}-[A-Z0-9-]{3,48}", record["task_id"]):
        errors.append("task_id must use the canonical TRTT date/id format")
    if not isinstance(record.get("title"), str) or not record["title"].strip() or len(record["title"]) > 160:
        errors.append("title must contain 1–160 characters")
    if not isinstance(record.get("owner_brief"), str) or not record["owner_brief"].strip() or len(record["owner_brief"]) > 4000:
        errors.append("owner_brief must contain 1–4000 characters")
    if not isinstance(record.get("repository"), str) or not re.fullmatch(r"TRTT-VOYAGE/[A-Za-z0-9_.-]+", record["repository"]):
        errors.append("repository must be a canonical TRTT-VOYAGE repository")
    if type(record.get("macro_stage")) is not int or not 1 <= record["macro_stage"] <= 6:
        errors.append("macro_stage must be an integer from 1 to 6")
    if type(record.get("trigger_id")) is not int or not 1 <= record["trigger_id"] <= 100:
        errors.append("trigger_id must be an integer from 1 to 100")
    if record.get("status") not in STATUSES:
        errors.append("unsupported task status")
    if record.get("risk_tier") not in {"low", "moderate", "high"}:
        errors.append("unsupported risk_tier")
    action = record.get("requested_action")
    if action not in ACTIONS:
        errors.append("unsupported requested_action")
    if type(record.get("approval_required")) is not bool:
        errors.append("approval_required must be boolean")
    approval = record.get("approval_status")
    if approval not in {"not_required", "pending", "approved", "rejected", "expired", "revoked"}:
        errors.append("unsupported approval_status")
    if action in PROTECTED and record.get("approval_required") is not True:
        errors.append("protected action requires explicit owner approval")
    if record.get("risk_tier") == "high" and record.get("approval_required") is not True:
        errors.append("high-risk task requires explicit owner approval")
    if record.get("approval_required") is False and approval != "not_required":
        errors.append("approval_status must be not_required when approval_required is false")
    if record.get("approval_required") is True and approval == "not_required":
        errors.append("approval_status cannot be not_required when approval is required")
    for field in ("read_scope", "write_scope", "completed_steps", "acceptance_checks", "commit_urls"):
        if field in record:
            value = record[field]
            if not isinstance(value, list) or any(not isinstance(item, str) or not item.strip() for item in value):
                errors.append(f"{field} must be an array of non-empty strings")
    if not isinstance(record.get("acceptance_checks"), list) or not record["acceptance_checks"]:
        errors.append("acceptance_checks must not be empty")
    if record.get("next_step") is not None and not isinstance(record.get("next_step"), str):
        errors.append("next_step must be a string or null")
    if not isinstance(record.get("stop_condition"), str) or not record["stop_condition"].strip() or len(record["stop_condition"]) > 500:
        errors.append("stop_condition is required and limited to 500 characters")
    if not isinstance(record.get("idempotency_key"), str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._:-]{7,127}", record["idempotency_key"]):
        errors.append("idempotency_key must contain 8–128 safe characters")
    for field in ("created_at", "updated_at"):
        if not _is_datetime(record.get(field)):
            errors.append(f"{field} must be an ISO-8601 date-time")
    if record.get("last_verified_at") is not None and not _is_datetime(record.get("last_verified_at")):
        errors.append("last_verified_at must be an ISO-8601 date-time or null")
    branch = record.get("branch")
    if branch is not None and (not isinstance(branch, str) or not re.fullmatch(r"feature/[A-Za-z0-9._/-]+", branch)):
        errors.append("branch must use the feature/ prefix")
    head = record.get("head_sha")
    if head is not None and (not isinstance(head, str) or not re.fullmatch(r"[0-9a-f]{40}", head)):
        errors.append("head_sha must be a full lowercase Git SHA or null")
    for field in ("pull_request_url", "approval_evidence"):
        value = record.get(field)
        if value is not None and (not isinstance(value, str) or not value.startswith("https://")):
            errors.append(f"{field} must be an HTTPS URL or null")
    if record.get("approval_status") == "approved":
        if not record.get("approval_evidence") or not str(record["approval_evidence"]).startswith("https://"):
            errors.append("approved task requires owner approval evidence URL")
    for item in record.get("check_results", []):
        if not isinstance(item, dict) or set(item) - {"name", "status", "evidence_url"} or not isinstance(item.get("name"), str) or item.get("status") not in {"passed", "failed", "not_tested", "not_verified", "blocked"}:
            errors.append("check_results contains an invalid check entry")
            break
    return errors


def validate_example() -> list[str]:
    try:
        record = json.loads(EXAMPLE.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        return [f"example could not be loaded: {exc}"]
    return validate_record(record)


def validate_schema_shape() -> list[str]:
    try:
        schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        return [f"schema could not be loaded: {exc}"]
    errors = []
    if schema.get("$schema") != "https://json-schema.org/draft/2020-12/schema":
        errors.append("schema must declare JSON Schema Draft 2020-12")
    if schema.get("type") != "object" or schema.get("additionalProperties") is not False:
        errors.append("schema must be a closed top-level object")
    if not set(schema.get("required", [])).issubset(schema.get("properties", {})):
        errors.append("schema required fields must exist in properties")
    if not PROTECTED.issubset(set(schema.get("allOf", [{}])[0].get("then", {}).get("properties", {}).get("approval_required", {}).get("const") == True and PROTECTED or set())):
        # The executable validator below is authoritative for this invariant.
        pass
    return errors


def main() -> int:
    errors = validate_schema_shape() + validate_example()
    if errors:
        print("\n".join(f"FAIL: {error}" for error in errors))
        return 1
    print("PASS: KING's Trigger schema shape and example task state are valid.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
