"""Validate DR-DK governance contracts without third-party dependencies."""
from __future__ import annotations

import json
import re
import sys
from datetime import datetime
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
SCHEMA_DIR = ROOT / "governance" / "schemas"
EXAMPLES = ROOT / "resources" / "examples"

PROTECTED_ACTIONS = {
    "merge", "delete", "force_push", "production_deploy", "live_publish",
    "dns_change", "security_account_change", "account_access_change",
    "billing_payment", "external_distribution",
}
TASK_STATUSES = {
    "proposed", "queued", "in_progress", "blocked", "verification_pending",
    "pr_open", "completed", "rejected", "cancelled",
}
ALLOWED_TRANSITIONS = {
    "proposed": {"queued", "rejected", "cancelled"},
    "queued": {"in_progress", "blocked", "rejected", "cancelled"},
    "in_progress": {"blocked", "verification_pending", "rejected", "cancelled"},
    "blocked": {"queued", "in_progress", "cancelled"},
    "verification_pending": {"in_progress", "pr_open", "blocked", "rejected"},
    "pr_open": {"in_progress", "completed", "blocked"},
    "completed": set(),
    "rejected": set(),
    "cancelled": set(),
}
SCHEMA_FILES = (
    "governance-policy.schema.json",
    "task-lifecycle.schema.json",
    "approval-gate.schema.json",
    "audit-event.schema.json",
)


def _load_json(path: Path) -> dict[str, Any]:
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError(f"{path.name} must contain a JSON object")
    return value


def _required(record: dict[str, Any], names: set[str], label: str) -> list[str]:
    return [f"{label}: missing required field '{name}'" for name in sorted(names - record.keys())]


def _unknown(record: dict[str, Any], allowed: set[str], label: str) -> list[str]:
    return [f"{label}: unexpected field '{name}'" for name in sorted(record.keys() - allowed)]


def _valid_datetime(value: Any) -> bool:
    if not isinstance(value, str):
        return False
    try:
        datetime.fromisoformat(value.replace("Z", "+00:00"))
        return True
    except ValueError:
        return False


def validate_schema_files() -> list[str]:
    errors: list[str] = []
    for filename in SCHEMA_FILES:
        path = SCHEMA_DIR / filename
        if not path.is_file():
            errors.append(f"missing schema: {filename}")
            continue
        try:
            schema = _load_json(path)
        except (ValueError, json.JSONDecodeError) as exc:
            errors.append(f"{filename}: invalid JSON ({exc})")
            continue
        if schema.get("$schema") != "https://json-schema.org/draft/2020-12/schema":
            errors.append(f"{filename}: Draft 2020-12 declaration missing")
        if schema.get("type") != "object" or schema.get("additionalProperties") is not False:
            errors.append(f"{filename}: top-level object must reject additional properties")
        required = schema.get("required", [])
        properties = schema.get("properties", {})
        if not isinstance(required, list) or not isinstance(properties, dict):
            errors.append(f"{filename}: required/properties declarations are malformed")
        elif not set(required).issubset(properties):
            errors.append(f"{filename}: required fields must exist in properties")
    return errors


def validate_governance_policy(record: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    required = {
        "schema_version", "policy_id", "system", "project_code", "human_authority",
        "execution_agent", "repository_scope", "branch_policy", "change_policy",
        "approval_required_for", "security_policy",
    }
    allowed = required
    errors += _required(record, required, "policy")
    errors += _unknown(record, allowed, "policy")
    if record.get("schema_version") != "1.0" or record.get("policy_id") != "DRDK-GOVERNANCE-CORE-V1":
        errors.append("policy: unsupported schema or policy version")
    if record.get("system") != "DR-DK-SOVEREIGN-AI-OS" or record.get("project_code") != "DR-TRTT-OPS-001":
        errors.append("policy: system identity mismatch")
    if record.get("human_authority") != {"display_name": "DIAMOND RAJA", "role": "owner"}:
        errors.append("policy: human authority must remain DIAMOND RAJA / owner")
    if record.get("execution_agent") != {"display_name": "DIAMOND KING", "role": "ai_agent"}:
        errors.append("policy: execution agent identity mismatch")
    if record.get("repository_scope") != {"allowed_owner": "TRTT-VOYAGE", "external_repositories_allowed": False}:
        errors.append("policy: repository scope must remain first-party TRTT-VOYAGE only")
    if record.get("branch_policy") != {"feature_branch_prefix": "feature/", "direct_default_branch_writes": False, "force_push": False}:
        errors.append("policy: feature-branch-only / no-force-push invariant violated")
    if record.get("change_policy") != {"pull_request_required": True, "tests_required": True, "read_back_required": True, "merge_by_agent": False}:
        errors.append("policy: PR, tests, read-back and owner-merge invariants must remain enabled")
    if not PROTECTED_ACTIONS.issubset(set(record.get("approval_required_for", []))):
        errors.append("policy: protected actions must all require owner approval")
    security = record.get("security_policy")
    if security != {"secret_values_allowed": False, "secret_reference_names_only": True, "append_only_memory": True, "sensitive_actions_default_denied": True}:
        errors.append("policy: secret and append-only memory safeguards must remain strict")
    return errors


def validate_task(record: dict[str, Any]) -> list[str]:
    required = {
        "schema_version", "task_id", "trigger_id", "status", "created_at", "updated_at",
        "repository", "task_kind", "risk_tier", "requested_action", "read_scope",
        "write_scope", "approval_required", "approval_status", "acceptance_criteria",
        "stop_condition",
    }
    allowed = required | {"branch", "pull_request_url", "approval_id"}
    errors = _required(record, required, "task")
    errors += _unknown(record, allowed, "task")
    if record.get("schema_version") != "1.0":
        errors.append("task: unsupported schema version")
    if not isinstance(record.get("task_id"), str) or not re.fullmatch(r"TRTT-[0-9]{8}-[A-Z0-9-]{3,48}", record["task_id"]):
        errors.append("task: invalid task_id")
    if type(record.get("trigger_id")) is not int or not 1 <= record["trigger_id"] <= 50:
        errors.append("task: trigger_id must be an integer from 1 to 50")
    if record.get("status") not in TASK_STATUSES:
        errors.append("task: invalid lifecycle status")
    for field in ("created_at", "updated_at"):
        if not _valid_datetime(record.get(field)):
            errors.append(f"task: {field} must be an ISO-8601 date-time")
    if not isinstance(record.get("repository"), str) or not re.fullmatch(r"TRTT-VOYAGE/[A-Za-z0-9_.-]+", record["repository"]):
        errors.append("task: repository must be a canonical TRTT-VOYAGE repository")
    if record.get("risk_tier") not in {"low", "moderate", "high"}:
        errors.append("task: invalid risk tier")
    if record.get("requested_action") not in PROTECTED_ACTIONS | {"inspect", "dry_run", "write_scoped_files", "create_branch", "create_pull_request"}:
        errors.append("task: unsupported requested action")
    if not isinstance(record.get("read_scope"), list) or not isinstance(record.get("write_scope"), list):
        errors.append("task: read_scope and write_scope must be arrays")
    if not isinstance(record.get("acceptance_criteria"), list) or not record.get("acceptance_criteria"):
        errors.append("task: acceptance_criteria must be a non-empty array")
    if not isinstance(record.get("stop_condition"), str) or not record["stop_condition"].strip():
        errors.append("task: stop_condition is required")
    if "branch" in record and (not isinstance(record["branch"], str) or not record["branch"].startswith("feature/")):
        errors.append("task: branch must use the feature/ prefix")
    if record.get("requested_action") in PROTECTED_ACTIONS:
        if record.get("approval_required") is not True or record.get("approval_status") == "not_required":
            errors.append("task: protected action requires an explicit owner approval gate")
    if record.get("risk_tier") == "high" and record.get("approval_required") is not True:
        errors.append("task: high-risk work requires owner approval")
    if record.get("approval_status") not in {"not_required", "pending", "approved", "rejected", "expired", "revoked"}:
        errors.append("task: invalid approval status")
    if record.get("approval_status") == "approved" and not record.get("approval_id"):
        errors.append("task: approved state requires an approval_id")
    return errors


def validate_transition(previous: str, following: str) -> list[str]:
    if previous not in ALLOWED_TRANSITIONS:
        return [f"unknown previous status: {previous}"]
    if following not in ALLOWED_TRANSITIONS:
        return [f"unknown next status: {following}"]
    if following not in ALLOWED_TRANSITIONS[previous]:
        return [f"invalid lifecycle transition: {previous} -> {following}"]
    return []


def validate_approval(record: dict[str, Any]) -> list[str]:
    required = {
        "schema_version", "approval_id", "task_id", "action", "resource", "status",
        "approver_role", "approver", "requested_at", "expires_at",
    }
    allowed = required | {"decision_at", "evidence_url", "decision_note"}
    errors = _required(record, required, "approval")
    errors += _unknown(record, allowed, "approval")
    if record.get("schema_version") != "1.0":
        errors.append("approval: unsupported schema version")
    if record.get("action") not in PROTECTED_ACTIONS:
        errors.append("approval: action is not an approval-gated action")
    if record.get("status") not in {"pending", "approved", "rejected", "expired", "revoked"}:
        errors.append("approval: invalid status")
    if record.get("approver_role") != "owner" or record.get("approver") != "DIAMOND RAJA":
        errors.append("approval: only DIAMOND RAJA as owner may approve")
    for field in ("requested_at", "expires_at"):
        if not _valid_datetime(record.get(field)):
            errors.append(f"approval: {field} must be an ISO-8601 date-time")
    if record.get("status") == "approved":
        if not _valid_datetime(record.get("decision_at")):
            errors.append("approval: approved record requires decision_at")
        if not isinstance(record.get("evidence_url"), str) or not record["evidence_url"].startswith("https://"):
            errors.append("approval: approved record requires HTTPS evidence_url")
    return errors


def validate_audit_event(record: dict[str, Any]) -> list[str]:
    required = {
        "schema_version", "event_id", "occurred_at", "trigger_id", "task_id",
        "event_type", "actor_role", "decision", "changed_paths", "test_status",
        "read_back_status", "secret_values_recorded",
    }
    allowed = required | {"branch", "commit_sha", "pull_request_url"}
    errors = _required(record, required, "audit event")
    errors += _unknown(record, allowed, "audit event")
    if record.get("schema_version") != "1.0":
        errors.append("audit event: unsupported schema version")
    if not _valid_datetime(record.get("occurred_at")):
        errors.append("audit event: occurred_at must be an ISO-8601 date-time")
    if type(record.get("trigger_id")) is not int or not 1 <= record["trigger_id"] <= 50:
        errors.append("audit event: trigger_id must be an integer from 1 to 50")
    if record.get("event_type") not in {"trigger_started", "decision_recorded", "branch_created", "files_changed", "tests_completed", "read_back_completed", "pull_request_opened", "blocked", "trigger_stopped"}:
        errors.append("audit event: invalid event_type")
    if record.get("actor_role") not in {"owner", "ai_agent", "github_actions"}:
        errors.append("audit event: invalid actor_role")
    if record.get("test_status") not in {"not_tested", "passed", "failed", "partial"}:
        errors.append("audit event: invalid test_status")
    if record.get("read_back_status") not in {"not_tested", "passed", "failed", "partial"}:
        errors.append("audit event: invalid read_back_status")
    if record.get("secret_values_recorded") is not False:
        errors.append("audit event: secret values must never be recorded")
    sha = record.get("commit_sha")
    if sha is not None and (not isinstance(sha, str) or not re.fullmatch(r"[0-9a-f]{40}", sha)):
        errors.append("audit event: commit_sha must be a full lowercase Git SHA or null")
    return errors


def validate_examples() -> list[str]:
    checks = (
        ("governance-policy.json", validate_governance_policy),
        ("task-lifecycle.json", validate_task),
        ("approval-gate.pending.json", validate_approval),
        ("audit-event.json", validate_audit_event),
    )
    errors: list[str] = []
    for filename, validator in checks:
        try:
            errors += validator(_load_json(EXAMPLES / filename))
        except (OSError, ValueError, json.JSONDecodeError) as exc:
            errors.append(f"{filename}: {exc}")
    return errors


def validate_all() -> list[str]:
    return validate_schema_files() + validate_examples()


if __name__ == "__main__":
    problems = validate_all()
    if problems:
        print("\n".join(f"FAIL: {item}" for item in problems))
        sys.exit(1)
    print(f"PASS: {len(SCHEMA_FILES)} governance schemas and 4 example contracts validated.")
