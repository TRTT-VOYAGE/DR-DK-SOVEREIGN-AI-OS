#!/usr/bin/env python3
"""Validate the public-safe DR-DK repository inventory and engine integration map."""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]


def load(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def validate(registry: dict[str, Any], engine_map: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    if not isinstance(registry, dict):
        return ["registry must be an object"]
    if not isinstance(engine_map, dict):
        return ["engine_map must be an object"]

    records = registry.get("repository_records")
    if not isinstance(records, list):
        return ["repository_records must be an array"]
    if any(not isinstance(item, dict) for item in records):
        return ["repository_records must contain only objects"]

    reconciliation = registry.get("inventory_reconciliation")
    if not isinstance(reconciliation, dict):
        return ["inventory_reconciliation must be an object"]

    public_count = reconciliation.get("public_record_count")
    private_count = reconciliation.get("private_repository_count")
    live_count = reconciliation.get("live_search_result_count")
    if registry.get("inventory_complete") is not True:
        errors.append("inventory must be reconciled against the current owner-scoped fork search")
    if not isinstance(public_count, int) or public_count < 0:
        errors.append("public_record_count must be a non-negative integer")
    elif len(records) != public_count or registry.get("inventory_count") != public_count:
        errors.append("active inventory count must match public_record_count and inventory_count")
    if not isinstance(private_count, int) or private_count < 0:
        errors.append("private_repository_count must be a non-negative aggregate integer")
    if isinstance(public_count, int) and isinstance(private_count, int):
        if live_count != public_count + private_count:
            errors.append("live search total must equal public records plus private aggregate")
    if reconciliation.get("private_identity_details_stored") is not False:
        errors.append("public inventory must not store private repository identity details")

    privacy = registry.get("public_registry_privacy", {})
    if not isinstance(privacy, dict) or privacy.get("private_repository_identifiers_stored") is not False:
        errors.append("public registry privacy policy must prohibit private repository identifiers")

    names = [item.get("repository") for item in records]
    ids = [item.get("repository_id") for item in records]
    if len(set(names)) != len(names):
        errors.append("duplicate repository names found")
    if any(not isinstance(value, int) for value in ids) or len(set(ids)) != len(ids):
        errors.append("repository IDs must be unique integers")

    for record in records:
        name = record.get("repository")
        if not isinstance(name, str) or not name.startswith("TRTT-VOYAGE/"):
            errors.append(f"invalid owner-qualified public repository identity: {name}")
        if record.get("visibility") != "public":
            errors.append(f"public registry must not contain private repository identities: {name}")
        if record.get("is_fork") is not True:
            errors.append(f"repository must be identified as a fork: {name}")
        if record.get("runtime_enabled") is not False:
            errors.append(f"repository runtime must remain disabled: {name}")
        if record.get("integration_status") == "enrolled":
            errors.append(f"discovery must not silently enroll repository: {name}")
        if record.get("allowed_operations") != ["inspect", "dry_run"]:
            errors.append(f"unsafe or unexpected operations: {name}")

    expected_visibility = {"public": public_count, "private": private_count}
    if reconciliation.get("visibility_counts") != expected_visibility:
        errors.append("visibility_counts must match the public record count and private aggregate")

    historical = registry.get("historical_records", [])
    if not isinstance(historical, list) or any(not isinstance(item, dict) for item in historical):
        return errors + ["historical_records must be an array of objects"]
    historical_names = [item.get("repository") for item in historical]
    if len(set(historical_names)) != len(historical_names):
        errors.append("duplicate historical repository names found")
    if set(names) & set(historical_names):
        errors.append("historical records must not overlap the active public inventory")
    if any(item.get("visibility") == "private" for item in historical):
        errors.append("historical public registry must not retain private repository identities")

    active_by_id = {item.get("repository_id"): item.get("repository") for item in records}
    for record in historical:
        status = record.get("reconciliation_status")
        if status == "renamed_alias":
            if active_by_id.get(record.get("repository_id")) != record.get("renamed_to"):
                errors.append(f"rename alias does not resolve by repository ID: {record.get('repository')}")
        elif status != "not_in_current_fork_search":
            errors.append(f"historical record lacks valid reconciliation status: {record.get('repository')}")

    if engine_map.get("schema_version") != 1:
        errors.append("engine map schema_version must equal 1")
    if engine_map.get("project_code") != "DR-TRTT-OPS-001":
        errors.append("engine map project_code is invalid")
    if engine_map.get("system") != "DR-DK-SOVEREIGN-AI-OS":
        errors.append("engine map system identity is invalid")

    interfaces = engine_map.get("interfaces")
    engines = engine_map.get("engines")
    relationships = engine_map.get("relationships")
    if not isinstance(interfaces, list) or not interfaces:
        errors.append("engine map interfaces must be a non-empty array")
        interfaces = []
    if not isinstance(engines, list) or not engines:
        errors.append("engine map engines must be a non-empty array")
        engines = []
    if not isinstance(relationships, list):
        errors.append("engine map relationships must be an array")
        relationships = []
    if not isinstance(engine_map.get("not_connected_yet"), list):
        errors.append("not_connected_yet must be an array")

    interface_ids = [item.get("id") for item in interfaces if isinstance(item, dict)]
    if len(interface_ids) != len(interfaces) or len(set(interface_ids)) != len(interface_ids):
        errors.append("interface records must be objects with unique IDs")
    for item in interfaces:
        if not isinstance(item, dict) or not all(isinstance(item.get(key), str) and item[key].strip() for key in ("id", "version", "purpose")):
            errors.append("every interface requires non-empty id, version and purpose")

    engine_ids = [item.get("id") for item in engines if isinstance(item, dict)]
    if len(engine_ids) != len(engines) or len(set(engine_ids)) != len(engine_ids):
        errors.append("engine records must be objects with unique IDs")
    known_repositories = set(names)
    historical_by_name = {item.get("repository"): item for item in historical}

    for engine in engines:
        if not isinstance(engine, dict):
            continue
        engine_id = engine.get("id")
        repository = engine.get("repository")
        if repository not in known_repositories:
            historical_record = historical_by_name.get(repository)
            blocked_historical = (
                historical_record is not None
                and engine.get("status") == "blocked_unverified"
                and engine.get("repository_reference_status") == "not_found_or_inaccessible_2026-12-08"
                and historical_record.get("reconciliation_status") == "not_in_current_fork_search"
            )
            private_redacted = (
                repository is None
                and engine.get("status") == "blocked_unverified"
                and engine.get("repository_reference_status") == "private_identity_redacted"
            )
            if not (blocked_historical or private_redacted):
                errors.append(f"engine references unknown repository (unknown or unverified repository): {engine_id}")
        if engine.get("runtime_enabled") is not False:
            errors.append(f"engine runtime must remain disabled: {engine_id}")
        if not isinstance(engine.get("connection_mode"), str) or not engine["connection_mode"].strip():
            errors.append(f"engine connection_mode is required: {engine_id}")
        if not isinstance(engine.get("role"), str) or not engine["role"].strip():
            errors.append(f"engine role is required: {engine_id}")
        if engine.get("allowed_operations") != ["inspect", "dry_run"]:
            errors.append(f"engine operations must remain inspect/dry_run only: {engine_id}")

    for edge in relationships:
        if not isinstance(edge, dict):
            errors.append("relationship entries must be objects")
            continue
        if edge.get("from") not in engine_ids or edge.get("to") not in engine_ids:
            errors.append(f"relationship endpoint unknown: {edge}")
        if not isinstance(edge.get("interface"), str) or not edge["interface"].strip():
            errors.append(f"relationship interface is required: {edge}")

    policy = engine_map.get("policy", {})
    if not isinstance(policy, dict) or policy.get("live_publish_and_production_deploy_require_founder_approval") is not True:
        errors.append("Founder approval gate for live publishing/deployment must remain enabled")
    return errors


def main() -> int:
    registry = load(ROOT / "governance/registry/repositories.json")
    engine_map = load(ROOT / "governance/registry/engine-map.json")
    errors = validate(registry, engine_map)
    if errors:
        print(json.dumps({"decision": "REJECTED", "errors": errors}, indent=2))
        return 1
    print(json.dumps({
        "decision": "VALIDATED",
        "public_repositories": len(registry["repository_records"]),
        "private_repository_count_aggregate": registry["inventory_reconciliation"]["private_repository_count"],
        "historical_records": len(registry.get("historical_records", [])),
        "engines": len(engine_map["engines"]),
        "relationships": len(engine_map["relationships"]),
        "runtime_enabled": False,
    }, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
