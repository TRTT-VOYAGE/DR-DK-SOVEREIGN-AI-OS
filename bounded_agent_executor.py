"""Bounded, deterministic plan simulation; deliberately no side effects.

T-47 models an executor boundary but does not execute real work. It validates
T-44 plans with T-45, rejects unresolved blockers and emits a bounded
simulation trace. No callback, plugin, provider, filesystem, network or tool
adapter can be supplied or invoked.
"""
from __future__ import annotations

import hashlib
import json
from typing import Any

from plan_validator import validate_plan


def simulate_plan(
    plan: Any,
    expected_request: dict[str, Any] | None = None,
    *,
    max_steps: int = 50,
) -> dict[str, Any]:
    """Return a deterministic dry-run trace; real execution is always disabled."""
    errors: list[str] = []

    if not isinstance(max_steps, int) or isinstance(max_steps, bool) or not 1 <= max_steps <= 50:
        errors.append("step_budget_invalid")

    validation = validate_plan(plan, expected_request)
    if not validation["valid"]:
        errors.append("plan_validation_failed")

    if isinstance(plan, dict):
        blockers = plan.get("blockers")
        if isinstance(blockers, list) and blockers:
            errors.append("plan_has_unresolved_blockers")
        steps = plan.get("steps")
    else:
        steps = None

    if isinstance(steps, list) and isinstance(max_steps, int) and not isinstance(max_steps, bool):
        if 1 <= max_steps <= 50 and len(steps) > max_steps:
            errors.append("step_budget_exceeded")

    # Stable, reason-code-only failure report. Do not echo plan fields.
    if errors:
        return {
            "schema_version": "1.0",
            "status": "rejected",
            "plan_id": None,  # Do not echo plan-controlled identifiers on rejection.
            "validation_passed": bool(validation["valid"]),
            "reason_codes": list(dict.fromkeys(errors)),
            "simulated_steps": [],
            "step_count": 0,
            "side_effects_performed": False,
            "tool_calls_performed": 0,
            "execution_permitted": False,
        }

    canonical = json.dumps(plan, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    fingerprint = hashlib.sha256(canonical.encode("utf-8")).hexdigest()
    trace = [
        {
            "step_id": step["step_id"],
            "state": "simulated",
            "dependency_count": len(step["depends_on"]),
        }
        for step in steps
    ]

    return {
        "schema_version": "1.0",
        "status": "simulation_complete",
        "plan_id": validation["plan_id"],
        "plan_sha256": fingerprint,
        "validation_passed": True,
        "reason_codes": [],
        "simulated_steps": trace,
        "step_count": len(trace),
        "side_effects_performed": False,
        "tool_calls_performed": 0,
        "execution_permitted": False,
    }
