"""Deterministic, proposal-only task plan generation for DR-DK SOVEREIGN AI OS.

This module performs local data transformation only. It never accesses files,
network services, GitHub, connectors, model providers or execution adapters.
"""
from __future__ import annotations

import hashlib
import json
import re
from typing import Any

_REQUEST_KEYS = {"task_id", "objective", "target", "scope", "risk_tier"}
_TARGET_KEYS = {"repository", "base_ref"}
_SCOPE_KEYS = {"allowed_paths", "excluded_actions", "constraints"}
_REPOSITORY_RE = re.compile(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")
_PATH_FORBIDDEN = {"", ".", ".."}
_REQUIRED_EXCLUSIONS = (
    "delete",
    "merge",
    "publish",
    "deploy",
    "secret_access",
    "cross_repository_write",
)


class PlanRequestError(ValueError):
    """Raised when a proposed task request is malformed or unsafe."""


def _text(value: Any, field: str, maximum: int) -> str:
    if not isinstance(value, str) or not value.strip():
        raise PlanRequestError(f"{field}_invalid")
    if len(value) > maximum:
        raise PlanRequestError(f"{field}_too_large")
    if any((ord(char) < 32 and char not in "\n\r\t") or ord(char) == 127 for char in value):
        raise PlanRequestError(f"{field}_control_character")
    return value


def _string_list(value: Any, field: str, maximum_items: int, *, allow_empty: bool) -> list[str]:
    if not isinstance(value, list) or len(value) > maximum_items:
        raise PlanRequestError(f"{field}_invalid")
    if not allow_empty and not value:
        raise PlanRequestError(f"{field}_empty")
    result = []
    for item in value:
        result.append(_text(item, field, 500))
    if len(result) != len(set(result)):
        raise PlanRequestError(f"{field}_duplicate")
    return result


def _validate_request(request: Any) -> dict[str, Any]:
    if not isinstance(request, dict) or set(request) != _REQUEST_KEYS:
        raise PlanRequestError("request_shape_invalid")

    task_id = _text(request["task_id"], "task_id", 120)
    objective = _text(request["objective"], "objective", 2000)
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}", task_id):
        raise PlanRequestError("task_id_invalid")

    target = request["target"]
    if not isinstance(target, dict) or set(target) != _TARGET_KEYS:
        raise PlanRequestError("target_shape_invalid")
    repository = _text(target["repository"], "repository", 250)
    base_ref = _text(target["base_ref"], "base_ref", 120)
    if not _REPOSITORY_RE.fullmatch(repository):
        raise PlanRequestError("repository_invalid")

    scope = request["scope"]
    if not isinstance(scope, dict) or set(scope) != _SCOPE_KEYS:
        raise PlanRequestError("scope_shape_invalid")
    allowed_paths = _string_list(scope["allowed_paths"], "allowed_paths", 100, allow_empty=True)
    for path in allowed_paths:
        if path.startswith("/") or "\\" in path or any(part in _PATH_FORBIDDEN for part in path.split("/")):
            raise PlanRequestError("allowed_path_invalid")
    excluded_actions = _string_list(scope["excluded_actions"], "excluded_actions", 100, allow_empty=False)
    constraints = _string_list(scope["constraints"], "constraints", 100, allow_empty=True)

    risk_tier = request["risk_tier"]
    if not isinstance(risk_tier, str) or risk_tier not in {"low", "medium", "high"}:
        raise PlanRequestError("risk_tier_invalid")

    return {
        "task_id": task_id,
        "objective": objective,
        "target": {"repository": repository, "base_ref": base_ref},
        "scope": {
            "allowed_paths": allowed_paths,
            "excluded_actions": excluded_actions,
            "constraints": constraints,
        },
        "risk_tier": risk_tier,
    }


def generate_plan(request: dict[str, Any]) -> dict[str, Any]:
    """Return a deterministic proposal; never execute any generated step."""
    task = _validate_request(request)
    canonical = json.dumps(task, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    plan_id = "PLAN-" + hashlib.sha256(canonical.encode("utf-8")).hexdigest()[:20].upper()

    target = task["target"]
    scope = task["scope"]
    repo = target["repository"]
    paths = scope["allowed_paths"]
    exclusions = list(scope["excluded_actions"])
    for action in _REQUIRED_EXCLUSIONS:
        if action not in exclusions:
            exclusions.append(action)

    blockers = []
    if not paths:
        blockers.append("allowed_paths_not_declared: define exact paths before implementation.")

    steps = [
        {
            "step_id": "S01",
            "title": "Inspect the declared target",
            "description": f"Inspect {repo} at {target['base_ref']} and confirm the requested task context; this plan does not perform the inspection.",
            "depends_on": [],
            "expected_evidence": ["Exact repository and base-ref read-back.", "Relevant existing files and constraints identified."],
        },
        {
            "step_id": "S02",
            "title": "Prepare the scoped change",
            "description": (
                "Prepare a proposal limited to: " + ", ".join(paths) + "."
                if paths else
                "Blocked until the owner or caller declares exact allowed paths; do not begin implementation."
            ),
            "depends_on": ["S01"],
            "expected_evidence": ["Proposed diff is limited to declared allowed paths."],
        },
        {
            "step_id": "S03",
            "title": "Verify the proposed change",
            "description": "Run relevant automated checks and inspect the resulting diff; record failures and untested areas without masking them.",
            "depends_on": ["S02"],
            "expected_evidence": ["Automated check results.", "Changed-file list and diff review."],
        },
        {
            "step_id": "S04",
            "title": "Review and record evidence",
            "description": "Prepare a review-ready report with exact outcomes, blockers and main-branch read-back requirements.",
            "depends_on": ["S03"],
            "expected_evidence": ["Review-ready evidence summary.", "Final read-back record after any separately authorized merge."],
        },
    ]

    approval_gates = ["Owner review before merge or any separately gated operation."]
    if task["risk_tier"] in {"medium", "high"}:
        approval_gates.append("Explicit owner approval before implementation due to the declared risk tier.")
    if task["risk_tier"] == "high":
        approval_gates.append("Security and privacy review before any handling of sensitive data or privileged capability.")

    return {
        "schema_version": "1.0",
        "plan_id": plan_id,
        "task_id": task["task_id"],
        "objective": task["objective"],
        "target": target,
        "scope": {
            "allowed_paths": paths,
            "excluded_actions": exclusions,
            "constraints": scope["constraints"],
        },
        "risk_tier": task["risk_tier"],
        "steps": steps,
        "approval_gates": approval_gates,
        "blockers": blockers,
        "assumptions": [],
        "status": "proposed",
        "execution_enabled": False,
    }


def serialize_plan(request: dict[str, Any]) -> str:
    """Serialize a plan canonically so equivalent input has byte-identical output."""
    return json.dumps(generate_plan(request), ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n"
