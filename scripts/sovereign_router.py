#!/usr/bin/env python3
"""Contract-aware DR-DK router: dry-run policy checks or public metadata-only inspection."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

# Support both direct-file execution and package execution from the repository root.
REPOSITORY_ROOT = str(Path(__file__).resolve().parents[1])
if REPOSITORY_ROOT not in sys.path:
    sys.path.insert(0, REPOSITORY_ROOT)

from scripts.github_readonly_adapter import (
    AdapterError,
    fetch_repository_metadata,
    load_contract,
)

SAFE_TASKS = {"inspect", "dry_run"}
REQUIRED_GLOBAL_GATES = (
    "delete_operations_enabled", "force_push_enabled",
    "default_branch_writes_allowed", "automatic_overwrite_allowed",
    "secret_values_accessed", "live_publishing_enabled",
    "production_deployment_enabled",
)


class RouterError(ValueError):
    pass


def _find_contract(contracts_dir: str | Path, repository: str) -> dict:
    root = Path(contracts_dir)
    if not root.is_dir():
        raise RouterError("Capability contracts directory does not exist")
    matches = []
    for path in sorted(root.rglob("*.json")):
        try:
            candidate = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        if (
            isinstance(candidate, dict)
            and candidate.get("repository") == repository
            and candidate.get("contract_status") in ("provisional_read_only", "reviewed")
        ):
            matches.append(path)
    if len(matches) != 1:
        raise RouterError(
            "Repository must have exactly one matching capability contract; "
            f"found {len(matches)}"
        )
    try:
        contract = load_contract(matches[0])
    except AdapterError as exc:
        raise RouterError(f"Capability contract rejected: {exc}") from exc
    if contract.get("repository") != repository:
        raise RouterError("Capability contract repository identity mismatch")
    if contract.get("contract_status") not in ("provisional_read_only", "reviewed"):
        raise RouterError("Capability contract status is not eligible for read-only inspection")
    if "inspect_metadata" not in contract.get("allowed_operations", []):
        raise RouterError("Capability contract does not allow metadata inspection")
    if contract.get("runtime_enabled") is not False:
        raise RouterError("Capability contract runtime must remain disabled")
    return contract


def route(
    registry: dict,
    repository: str,
    task: str,
    contracts_dir: str | Path = "contracts",
    metadata_fetcher=None,
) -> dict:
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
    matches = [
        item for item in records
        if isinstance(item, dict) and item.get("repository") == repository
    ]
    if len(matches) != 1:
        raise RouterError("Repository is unknown or duplicated; no route created")
    record = matches[0]
    if task not in record.get("allowed_operations", []):
        raise RouterError("Requested task is not allowed for this repository")

    base = {
        "system": registry.get("system", "DR-DK-SOVEREIGN-AI-OS"),
        "project_code": registry.get("project_code", "DR-TRTT-OPS-001"),
        "repository": repository,
        "task": task,
        "repository_runtime": "DISABLED",
        "repository_write_performed": False,
        "secrets_accessed": False,
        "live_action_performed": False,
    }
    if task == "dry_run":
        return {
            **base,
            "decision": "DRY_RUN_ONLY",
            "target_access_performed": False,
            "next_gate": (
                "Review repository identity, provenance, permissions, workflows, "
                "security and capability contract before enrollment."
            ),
        }

    contract = _find_contract(contracts_dir, repository)
    fetcher = metadata_fetcher or fetch_repository_metadata
    try:
        metadata = fetcher(contract)
    except AdapterError as exc:
        raise RouterError(f"Read-only metadata inspection failed: {exc}") from exc
    if metadata.get("repository", "").casefold() != repository.casefold():
        raise RouterError("Metadata adapter returned a different repository identity")
    return {
        **base,
        "decision": "READ_ONLY_METADATA_FETCHED",
        "target_access_performed": True,
        "request_method": "GET",
        "metadata": metadata,
        "contract_status": contract["contract_status"],
        "enrollment_status": contract["enrollment_status"],
        "next_gate": (
            "Metadata only. Complete provenance, license, workflow, dependency and "
            "security review before requesting enrollment or any broader capability."
        ),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--registry", default="registry/repositories.json")
    parser.add_argument("--contracts-dir", default="contracts")
    parser.add_argument("--repository", required=True)
    parser.add_argument("--task", required=True, choices=sorted(SAFE_TASKS))
    args = parser.parse_args()
    try:
        registry = json.loads(Path(args.registry).read_text(encoding="utf-8"))
        result = route(
            registry, args.repository, args.task,
            contracts_dir=args.contracts_dir,
        )
    except (OSError, json.JSONDecodeError, RouterError) as exc:
        print(json.dumps({"decision": "REJECTED", "reason": str(exc)}, indent=2))
        return 2
    print(json.dumps(result, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
