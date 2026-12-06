"""Fail-closed, pure-local validation for DR-DK proposed plan envelopes.

Validation is not authorization. A valid plan remains a proposal and this
module never executes steps or accesses files, networks, providers or tools.
"""
from __future__ import annotations

import re
from typing import Any

_REQUIRED_EXCLUSIONS = {
    "delete", "merge", "publish", "deploy", "secret_access",
    "cross_repository_write",
}
_TOP_LEVEL = {
    "schema_version", "plan_id", "task_id", "objective", "target", "scope",
    "risk_tier", "steps", "approval_gates", "blockers", "assumptions",
    "status", "execution_enabled",
}
_TARGET = {"repository", "base_ref"}
_SCOPE = {"allowed_paths", "excluded_actions", "constraints"}
_STEP = {"step_id", "title", "description", "depends_on", "expected_evidence"}
_REPO = re.compile(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")
_PLAN_ID = re.compile(r"^PLAN-[A-Z0-9_-]{1,80}$")
_STEP_ID = re.compile(r"^S[0-9]{2}$")


def _is_text(value: Any, maximum: int) -> bool:
    return (
        isinstance(value, str)
        and bool(value.strip())
        and len(value) <= maximum
        and not any((ord(ch) < 32 and ch not in "\n\r\t") or ord(ch) == 127 for ch in value)
    )


def _string_list(value: Any, *, minimum: int = 0, maximum: int = 100) -> bool:
    return (
        isinstance(value, list)
        and minimum <= len(value) <= maximum
        and all(_is_text(item, 2000) for item in value)
        and len(value) == len(set(value))
    )


def _add(errors: list[str], code: str) -> None:
    if code not in errors:
        errors.append(code)


def validate_plan(plan: Any, expected_request: dict[str, Any] | None = None) -> dict[str, Any]:
    """Validate a proposed plan and optionally bind it to its original request.

    Error output contains stable reason codes only, never rejected plan content.
    """
    errors: list[str] = []
    if not isinstance(plan, dict):
        return {
            "schema_version": "1.0", "valid": False,
            "errors": ["plan_not_object"], "warnings": [],
            "plan_id": None, "execution_permitted": False,
        }

    if set(plan) != _TOP_LEVEL:
        _add(errors, "plan_shape_invalid")
    if plan.get("schema_version") != "1.0":
        _add(errors, "schema_version_invalid")
    if not _is_text(plan.get("plan_id"), 100) or not _PLAN_ID.fullmatch(plan.get("plan_id", "")):
        _add(errors, "plan_id_invalid")
    if not _is_text(plan.get("task_id"), 120):
        _add(errors, "task_id_invalid")
    if not _is_text(plan.get("objective"), 2000):
        _add(errors, "objective_invalid")

    target = plan.get("target")
    if not isinstance(target, dict) or set(target) != _TARGET:
        _add(errors, "target_shape_invalid")
    else:
        if not _is_text(target.get("repository"), 250) or not _REPO.fullmatch(target.get("repository", "")):
            _add(errors, "repository_invalid")
        if not _is_text(target.get("base_ref"), 120):
            _add(errors, "base_ref_invalid")

    scope = plan.get("scope")
    if not isinstance(scope, dict) or set(scope) != _SCOPE:
        _add(errors, "scope_shape_invalid")
    else:
        paths = scope.get("allowed_paths")
        exclusions = scope.get("excluded_actions")
        constraints = scope.get("constraints")
        if not _string_list(paths, maximum=100):
            _add(errors, "allowed_paths_invalid")
        else:
            for path in paths:
                if path.startswith("/") or "\\" in path or any(part in {"", ".", ".."} for part in path.split("/")):
                    _add(errors, "allowed_path_unsafe")
                    break
        if not _string_list(exclusions, minimum=1):
            _add(errors, "excluded_actions_invalid")
        elif not _REQUIRED_EXCLUSIONS.issubset(set(exclusions)):
            _add(errors, "mandatory_exclusions_missing")
        if not _string_list(constraints, maximum=100):
            _add(errors, "constraints_invalid")

    risk = plan.get("risk_tier")
    if not isinstance(risk, str) or risk not in {"low", "medium", "high"}:
        _add(errors, "risk_tier_invalid")

    steps = plan.get("steps")
    valid_steps = isinstance(steps, list) and 1 <= len(steps) <= 50
    ids: list[str] = []
    if not valid_steps:
        _add(errors, "steps_invalid")
    else:
        for step in steps:
            if not isinstance(step, dict) or set(step) != _STEP:
                _add(errors, "step_shape_invalid")
                continue
            sid = step.get("step_id")
            if not _is_text(sid, 3) or not _STEP_ID.fullmatch(sid):
                _add(errors, "step_id_invalid")
            else:
                ids.append(sid)
            if not _is_text(step.get("title"), 120):
                _add(errors, "step_title_invalid")
            if not _is_text(step.get("description"), 1000):
                _add(errors, "step_description_invalid")
            if not _string_list(step.get("depends_on"), maximum=50):
                _add(errors, "dependencies_invalid")
            if not _string_list(step.get("expected_evidence"), minimum=1, maximum=50):
                _add(errors, "expected_evidence_invalid")

        if len(ids) != len(set(ids)):
            _add(errors, "duplicate_step_ids")
        if len(ids) == len(steps):
            index = {sid: pos for pos, sid in enumerate(ids)}
            graph: dict[str, list[str]] = {sid: [] for sid in ids}
            for pos, step in enumerate(steps):
                sid = ids[pos]
                deps = step.get("depends_on", [])
                if not isinstance(deps, list):
                    continue
                for dep in deps:
                    if not isinstance(dep, str) or dep not in index:
                        _add(errors, "dependency_unknown")
                    elif dep == sid:
                        _add(errors, "dependency_self_reference")
                    else:
                        graph[sid].append(dep)
                        if index[dep] >= pos:
                            _add(errors, "dependency_order_invalid")
            visiting: set[str] = set()
            visited: set[str] = set()

            def visit(node: str) -> bool:
                if node in visiting:
                    return False
                if node in visited:
                    return True
                visiting.add(node)
                for parent in graph[node]:
                    if not visit(parent):
                        return False
                visiting.remove(node)
                visited.add(node)
                return True

            if not all(visit(node) for node in graph):
                _add(errors, "dependency_cycle")

    gates = plan.get("approval_gates")
    if not _string_list(gates, maximum=50):
        _add(errors, "approval_gates_invalid")
        gates = []
    if isinstance(risk, str):
        if risk in {"medium", "high"} and not any("before implementation" in gate for gate in gates):
            _add(errors, "implementation_approval_gate_missing")
        if risk == "high" and not any("Security and privacy review" in gate for gate in gates):
            _add(errors, "security_review_gate_missing")

    if not _string_list(plan.get("blockers"), maximum=100):
        _add(errors, "blockers_invalid")
    if not _string_list(plan.get("assumptions"), maximum=100):
        _add(errors, "assumptions_invalid")
    if plan.get("status") != "proposed":
        _add(errors, "status_not_proposed")
    if plan.get("execution_enabled") is not False:
        _add(errors, "execution_must_remain_disabled")

    if expected_request is not None:
        if not isinstance(expected_request, dict):
            _add(errors, "expected_request_invalid")
        else:
            if plan.get("task_id") != expected_request.get("task_id"):
                _add(errors, "task_id_mismatch")
            if plan.get("objective") != expected_request.get("objective"):
                _add(errors, "objective_mismatch")
            if plan.get("target") != expected_request.get("target"):
                _add(errors, "target_mismatch")
            expected_scope = expected_request.get("scope")
            if isinstance(scope, dict) and isinstance(expected_scope, dict):
                if scope.get("allowed_paths") != expected_scope.get("allowed_paths"):
                    _add(errors, "allowed_paths_widened_or_changed")
                if scope.get("constraints") != expected_scope.get("constraints"):
                    _add(errors, "constraints_changed")
                requested_exclusions = expected_scope.get("excluded_actions")
                actual_exclusions = scope.get("excluded_actions")
                if isinstance(requested_exclusions, list) and isinstance(actual_exclusions, list):
                    if not all(isinstance(item, str) for item in requested_exclusions + actual_exclusions):
                        _add(errors, "exclusions_invalid")
                    elif not set(requested_exclusions).issubset(set(actual_exclusions)):
                        _add(errors, "exclusions_weakened")
                else:
                    _add(errors, "expected_exclusions_invalid")
            if plan.get("risk_tier") != expected_request.get("risk_tier"):
                _add(errors, "risk_tier_mismatch")

    return {
        "schema_version": "1.0",
        "valid": not errors,
        "errors": errors,
        "warnings": [],
        "plan_id": plan.get("plan_id") if _is_text(plan.get("plan_id"), 100) else None,
        "execution_permitted": False,
    }
