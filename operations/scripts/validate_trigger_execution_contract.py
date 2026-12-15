#!/usr/bin/env python3
"""Validate the disabled-by-default Trigger Execution Reliability contract."""
from __future__ import annotations
import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
CONTRACT_PATH = ROOT / "governance/contracts/trigger-execution-reliability.contract.json"
REQUIRED_STATES = {"planned", "inspected", "implemented", "tested", "pr_ready", "merged", "verified", "blocked", "cancelled"}
REQUIRED_IDEMPOTENCY_FIELDS = {"owner", "repository", "work_unit_id", "action", "payload_sha256"}
RETRYABLE = {"rate_limit", "transient_server", "network_timeout"}
NON_RETRYABLE = {"permission", "validation", "policy", "ownership", "conflict", "not_found"}


def validate(contract: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    if not isinstance(contract, dict):
        return ["contract must be an object"]
    if contract.get("schema_version") != 1:
        errors.append("schema_version must equal 1")
    if contract.get("runtime_enabled") is not False:
        errors.append("contract must keep runtime disabled")
    lifecycle = contract.get("lifecycle", {})
    states = lifecycle.get("states", [])
    if set(states) != REQUIRED_STATES:
        errors.append("lifecycle states must match the complete governed state set")
    allowed = {tuple(edge) for edge in lifecycle.get("allowed_transitions", []) if isinstance(edge, list) and len(edge) == 2}
    for forbidden in lifecycle.get("forbidden_shortcuts", []):
        if "->" in forbidden:
            source, target = forbidden.split("->", 1)
            if (source.strip(), target.strip()) in allowed:
                errors.append(f"forbidden transition is also allowed: {forbidden}")
    if ("planned", "merged") in allowed or ("implemented", "verified") in allowed:
        errors.append("lifecycle permits a forbidden state shortcut")
    idempotency = contract.get("idempotency", {})
    if idempotency.get("required") is not True:
        errors.append("idempotency must be required")
    if not REQUIRED_IDEMPOTENCY_FIELDS.issubset(set(idempotency.get("key_fields", []))):
        errors.append("idempotency key fields are incomplete")
    if idempotency.get("same_key_different_payload") != "reject_conflict_and_preserve_original_record":
        errors.append("conflicting payload reuse must fail closed")
    retry = contract.get("retry", {})
    if retry.get("max_attempts") != 3:
        errors.append("retry budget must be capped at three attempts")
    if set(retry.get("retryable_errors", [])) != RETRYABLE:
        errors.append("retryable error taxonomy is incomplete or overbroad")
    if not NON_RETRYABLE.issubset(set(retry.get("non_retryable_errors", []))):
        errors.append("non-retryable error taxonomy is incomplete")
    if retry.get("destructive_or_protected_actions_retryable") is not False:
        errors.append("destructive/protected actions must never retry automatically")
    if retry.get("retry_exhaustion_state") != "blocked":
        errors.append("retry exhaustion must transition to blocked")
    claims = contract.get("claims", {})
    if claims.get("single_active_claim_per_work_unit") is not True:
        errors.append("a work unit must have at most one active claim")
    if claims.get("lease_required") is not True or claims.get("heartbeat_required") is not True:
        errors.append("lease and heartbeat are required")
    if not isinstance(claims.get("maximum_lease_seconds"), int) or claims["maximum_lease_seconds"] <= 0:
        errors.append("maximum lease duration must be a positive integer")
    ordering = contract.get("dependency_ordering", {})
    if ordering.get("requires_dag") is not True or ordering.get("cycle_detection_required") is not True:
        errors.append("dependency graph must be acyclic and cycle detection required")
    if ordering.get("unknown_dependency_policy") != "block_work_unit":
        errors.append("unknown dependencies must block the work unit")
    if ordering.get("readiness_rule") != "all_dependencies_verified" or ordering.get("deterministic_topological_order") is not True:
        errors.append("dependency readiness and deterministic order are required")

    pause_cancel = contract.get("pause_cancel", {})
    if pause_cancel.get("pause_supported") is not True or pause_cancel.get("pause_requires_checkpoint") is not True:
        errors.append("pause must be supported and checkpointed")
    if pause_cancel.get("resume_requires_head_sha_and_evidence_revalidation") is not True:
        errors.append("resume must revalidate head SHA and prior evidence")
    if pause_cancel.get("cancel_is_terminal") is not True or pause_cancel.get("cancel_requires_owner_approval") is not True:
        errors.append("cancellation must be terminal and Owner-approved")
    if pause_cancel.get("no_cancel_after_merged") is not True:
        errors.append("merged work units cannot be retroactively cancelled")

    dead_letter = contract.get("dead_letter", {})
    required_dead_letter = {"work_unit_id", "repository", "action", "payload_sha256", "attempts", "last_error_class", "evidence_refs", "created_at_utc"}
    if dead_letter.get("enabled") is not False:
        errors.append("dead-letter runtime must remain disabled")
    if dead_letter.get("on_retry_exhaustion") != "append_dead_letter_record_and_block":
        errors.append("retry exhaustion must append a dead-letter record and block")
    if not required_dead_letter.issubset(set(dead_letter.get("required_fields", []))):
        errors.append("dead-letter evidence fields are incomplete")
    if dead_letter.get("requeue_requires_owner_approval") is not True or dead_letter.get("automatic_requeue") is not False:
        errors.append("dead-letter requeue must be manual and Owner-approved")
    if dead_letter.get("requeue_creates_new_work_unit_attempt") is not True:
        errors.append("dead-letter requeue must create a new work-unit attempt")

    checkpoint = contract.get("checkpoint", {})
    required_checkpoint = {"work_unit_id", "repository", "branch", "base_sha", "head_sha", "completed_step", "next_step", "attempt", "lease_version", "evidence_refs", "updated_at_utc"}
    if not required_checkpoint.issubset(set(checkpoint.get("required_fields", []))):
        errors.append("checkpoint fields are incomplete")
    if checkpoint.get("append_only") is not True:
        errors.append("checkpoint history must be append-only")
    policy = contract.get("policy", {})
    if policy.get("owner_approval_required_for_protected_actions") is not True:
        errors.append("protected actions must require Owner approval")
    if policy.get("no_automatic_merge") is not True or policy.get("no_default_branch_write") is not True:
        errors.append("automatic merge and default-branch writes must remain prohibited")
    return errors


def main() -> int:
    contract = json.loads(CONTRACT_PATH.read_text(encoding="utf-8"))
    errors = validate(contract)
    if errors:
        print(json.dumps({"decision": "REJECTED", "errors": errors}, indent=2))
        return 1
    print(json.dumps({"decision": "VALIDATED", "contract_id": contract["contract_id"], "runtime_enabled": contract["runtime_enabled"], "states": len(contract["lifecycle"]["states"]), "retry_budget": contract["retry"]["max_attempts"]}, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
