"""Fail-closed local policy preflight for narrowly allowlisted read-only tool calls.

This module evaluates policy eligibility only. It never invokes a tool, verifies
caller identity, validates approval credentials, or grants execution permission.
"""
from __future__ import annotations

import re
import unicodedata
from typing import Any

_REPOSITORY = re.compile(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")
_CALL_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}$")
_READ_ONLY_TOOLS = {
    "github.get_repository": "repository_read",
    "github.get_file": "file_read",
    "github.list_pull_requests": "pull_request_list",
    "github.get_workflow_runs": "workflow_run_list",
}
_CALL_KEYS = {
    "call_id", "tool_name", "operation", "repository", "path",
    "risk_tier", "cross_repository",
}
_POLICY_KEYS = {"repository", "allowed_path_prefixes"}


def _text(value: Any, maximum: int) -> bool:
    return (
        isinstance(value, str)
        and bool(value.strip())
        and len(value) <= maximum
        and not any((ord(ch) < 32 and ch not in "\\n\\r\\t") or ord(ch) == 127 for ch in value)
    )


def _contains_unsafe_path_characters(path: str) -> bool:
    """Reject invisible formatting, controls and Unicode line separators."""
    return any(unicodedata.category(ch) in {"Cc", "Cf", "Cs", "Zl", "Zp"} for ch in path)


def _safe_relative_path(path: Any) -> bool:
    if (
        not _text(path, 500)
        or _contains_unsafe_path_characters(path)
        or path.startswith("/")
        or "\\" in path
    ):
        return False
    parts = path.split("/")
    return all(part not in {"", ".", ".."} for part in parts)


def _path_is_within(path: str, prefixes: list[str]) -> bool:
    return any(path == prefix or path.startswith(prefix.rstrip("/") + "/") for prefix in prefixes)


def authorize_tool_call(tool_call: Any, policy: Any) -> dict[str, Any]:
    """Return a deterministic policy preflight; invocation is always disabled.

    The policy is an explicitly supplied scope descriptor, not proof of caller
    identity or owner approval. Only four fixed read-only GitHub tool labels
    are eligible. Every mutation, unknown tool, cross-repository request,
    malformed input, and out-of-scope path is denied.
    """
    reasons: list[str] = []

    def reject(code: str) -> None:
        if code not in reasons:
            reasons.append(code)

    if not isinstance(tool_call, dict):
        reject("tool_call_not_object")
        call = {}
    else:
        call = tool_call
        if set(call) != _CALL_KEYS:
            reject("tool_call_shape_invalid")

    if not _text(call.get("call_id"), 120) or not _CALL_ID.fullmatch(call.get("call_id", "")):
        reject("call_id_invalid")

    tool_name = call.get("tool_name")
    if not isinstance(tool_name, str) or tool_name not in _READ_ONLY_TOOLS:
        reject("tool_not_allowlisted")
    expected_operation = _READ_ONLY_TOOLS.get(tool_name) if isinstance(tool_name, str) else None
    if call.get("operation") != expected_operation:
        reject("operation_not_allowlisted")

    repository = call.get("repository")
    if not _text(repository, 250) or not _REPOSITORY.fullmatch(repository):
        reject("repository_invalid")

    if call.get("risk_tier") != "low":
        reject("risk_tier_not_low")
    if call.get("cross_repository") is not False:
        reject("cross_repository_not_permitted")

    if not isinstance(policy, dict) or set(policy) != _POLICY_KEYS:
        reject("policy_shape_invalid")
        policy = {}
    policy_repo = policy.get("repository")
    if not _text(policy_repo, 250) or not _REPOSITORY.fullmatch(policy_repo):
        reject("policy_repository_invalid")
    elif repository != policy_repo:
        reject("repository_out_of_scope")

    prefixes = policy.get("allowed_path_prefixes")
    if not isinstance(prefixes, list) or len(prefixes) > 100 or any(not _safe_relative_path(p) for p in prefixes):
        reject("path_policy_invalid")
        prefixes = []

    path = call.get("path")
    if tool_name == "github.get_file":
        if not _safe_relative_path(path):
            reject("path_invalid")
        elif not _path_is_within(path, prefixes):
            reject("path_out_of_scope")
    elif path is not None:
        reject("unexpected_path")

    allowed = not reasons
    return {
        "schema_version": "1.0",
        "call_id": None,  # Never echo caller-controlled identifiers into reports.
        "policy_decision": "allow_read_only_preflight" if allowed else "deny",
        "eligible": allowed,
        "reason_codes": reasons,
        "authorization_verified": False,
        "owner_approval_verified": False,
        "tool_invocation_permitted": False,
        "execution_permitted": False,
    }
