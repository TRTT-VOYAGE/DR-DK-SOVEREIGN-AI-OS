#!/usr/bin/env python3
"""Policy-only DR-DK router. It validates requests; it never contacts target repos."""
from __future__ import annotations
import argparse, json, sys
from pathlib import Path

SAFE_TASKS = {"inspect", "dry_run"}
REQUIRED_GLOBAL_GATES = (
    "delete_operations_enabled", "force_push_enabled",
    "default_branch_writes_allowed", "automatic_overwrite_allowed",
    "secret_values_accessed", "live_publishing_enabled",
    "production_deployment_enabled",
)

class RouterError(ValueError):
    pass

def route(registry: dict, repository: str, task: str) -> dict:
    if task not in SAFE_TASKS:
        raise RouterError(f"Task is not supported by this router: {task}")
    gates = registry.get("global_safety")
    if not isinstance(gates, dict):
        raise RouterError("Registry global_safety policy is missing")
    unsafe = [key for key in REQUIRED_GLOBAL_GATES if gates.get(key) is not False]
    if unsafe:
        raise RouterError("Safety gates must all be explicitly false: " + ", ".join(unsafe))
    records = registry.get("repository_records")
    if not isinstance(records, list):
        raise RouterError("Registry repository_records must be an array")
    matches = [item for item in records if item.get("repository") == repository]
    if len(matches) != 1:
        raise RouterError("Repository is unknown or duplicated; no route created")
    record = matches[0]
    if task not in record.get("allowed_operations", []):
        raise RouterError("Requested task is not allowed for this repository")
    runtime = "REVIEW_REQUIRED" if record.get("integration_status") == "enrolled" or record.get("runtime_enabled") is True else "DISABLED"
    return {
        "system": registry.get("system", "DR-DK-SOVEREIGN-AI-OS"),
        "project_code": registry.get("project_code", "DR-TRTT-OPS-001"),
        "repository": repository, "task": task, "decision": "DRY_RUN_ONLY",
        "repository_runtime": runtime, "target_access_performed": False,
        "repository_write_performed": False, "secrets_accessed": False,
        "live_action_performed": False,
        "next_gate": "Review repository identity, provenance, permissions, workflows, security and capability contract before enrollment."
    }

def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--registry", default="registry/repositories.json")
    parser.add_argument("--repository", required=True)
    parser.add_argument("--task", required=True, choices=sorted(SAFE_TASKS))
    args = parser.parse_args()
    try:
        registry = json.loads(Path(args.registry).read_text(encoding="utf-8"))
        result = route(registry, args.repository, args.task)
    except (OSError, json.JSONDecodeError, RouterError) as exc:
        print(json.dumps({"decision": "REJECTED", "reason": str(exc)}, indent=2))
        return 2
    print(json.dumps(result, indent=2))
    return 0

if __name__ == "__main__":
    sys.exit(main())
