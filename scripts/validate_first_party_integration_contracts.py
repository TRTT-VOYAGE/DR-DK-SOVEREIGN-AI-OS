"""Offline validator for first-party metadata-only integration contracts."""
from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
CONTRACT_DIR = ROOT / "contracts" / "first-party"
SCHEMA_PATH = ROOT / "schemas" / "first-party-integration-contract.schema.json"
REQUIRED = {
    "schema_version", "contract_id", "system", "project_code", "repository",
    "repository_id", "default_branch", "visibility", "inspected_main_sha",
    "integration_mode", "data_boundary", "rights_boundary", "source_access",
    "enrollment_status", "runtime_enabled", "allowed_operations",
    "denied_operations", "allowed_api_methods", "allowed_endpoints",
    "owner_approval_required_for", "evidence_status",
}
DENIED = {
    "code_copy", "source_sync", "secret_read", "private_data_transfer", "publish",
    "deploy", "delete", "force_push", "write_dispatch", "asset_copy", "memory_export",
}
EXPECTED_REPOSITORIES = {
    "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",
    "TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-",
    "TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT",
    "TRTT-VOYAGE/TRTT-Voyage-Publishing-Website",
    "TRTT-VOYAGE/DR-DK-SAAS-NEW",
}


def load_contracts() -> list[dict[str, Any]]:
    contracts = []
    for path in sorted(CONTRACT_DIR.glob("*.json")):
        value = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(value, dict):
            raise ValueError(f"{path.name}: contract must be a JSON object")
        contracts.append(value)
    return contracts


def validate_contract(item: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    missing = REQUIRED - item.keys()
    unknown = item.keys() - REQUIRED
    errors.extend(f"missing field: {key}" for key in sorted(missing))
    errors.extend(f"unexpected field: {key}" for key in sorted(unknown))
    if missing or unknown:
        return errors
    if item["schema_version"] != "1.0" or item["system"] != "DR-DK-SOVEREIGN-AI-OS" or item["project_code"] != "DR-TRTT-OPS-001":
        errors.append("system/schema identity mismatch")
    if not isinstance(item["contract_id"], str) or not re.fullmatch(r"DRDK-FPI-[0-9]{3}", item["contract_id"]):
        errors.append("invalid contract_id")
    if not isinstance(item["repository"], str) or not re.fullmatch(r"TRTT-VOYAGE/[A-Za-z0-9_.-]+", item["repository"]):
        errors.append("repository must be an exact TRTT-VOYAGE owner/name")
    if type(item["repository_id"]) is not int or item["repository_id"] < 1:
        errors.append("repository_id must be a positive integer")
    if item["default_branch"] != "main":
        errors.append("default_branch must match the verified main branch")
    if item["visibility"] not in {"public", "private"}:
        errors.append("invalid visibility")
    if not isinstance(item["inspected_main_sha"], str) or not re.fullmatch(r"[0-9a-f]{40}", item["inspected_main_sha"]):
        errors.append("inspected_main_sha must be a full lowercase Git SHA")
    if item["integration_mode"] not in {"self_reference", "metadata_adapter_candidate", "reference_only"}:
        errors.append("invalid integration_mode")
    if item["data_boundary"] not in {"public", "internal", "sensitive"}:
        errors.append("invalid data_boundary")
    if not isinstance(item["rights_boundary"], str) or not 20 <= len(item["rights_boundary"]) <= 500:
        errors.append("rights_boundary must be 20-500 characters")
    if item["source_access"] != "metadata_reference_only":
        errors.append("source access must remain metadata_reference_only")
    if item["enrollment_status"] != "not_enrolled" or item["runtime_enabled"] is not False:
        errors.append("contracts must remain not enrolled with runtime disabled")
    if item["allowed_operations"] != ["registry_reference"]:
        errors.append("only registry_reference may be allowed")
    if not isinstance(item["denied_operations"], list) or not DENIED.issubset(set(item["denied_operations"])):
        errors.append("all sensitive/source-transfer operations must be denied")
    if item["allowed_api_methods"] != [] or item["allowed_endpoints"] != []:
        errors.append("no API methods/endpoints are enabled in this metadata-only phase")
    if not isinstance(item["owner_approval_required_for"], list) or not item["owner_approval_required_for"]:
        errors.append("owner approval requirements must be explicit")
    if item["evidence_status"] != "identity_and_selected_document_review_only":
        errors.append("evidence status must not overstate the audit")
    if item["repository"].endswith("PRIVATE-VAULT"):
        if item["integration_mode"] != "reference_only" or item["data_boundary"] != "sensitive":
            errors.append("Private Vault must remain sensitive and reference-only")
    return errors


def validate_all() -> list[str]:
    errors: list[str] = []
    try:
        schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
        contracts = load_contracts()
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        return [f"cannot load contract inputs: {exc}"]
    if schema.get("$schema") != "https://json-schema.org/draft/2020-12/schema" or schema.get("additionalProperties") is not False:
        errors.append("schema must declare Draft 2020-12 and reject additional properties")
    if set(schema.get("required", [])) != REQUIRED:
        errors.append("schema required fields do not match validator contract")
    names = [item.get("repository") for item in contracts]
    ids = [item.get("repository_id") for item in contracts]
    if len(contracts) != 5 or set(names) != EXPECTED_REPOSITORIES or len(set(ids)) != 5:
        errors.append("expected exactly five unique designated first-party repositories and IDs")
    for item in contracts:
        errors.extend(f"{item.get('contract_id', 'unknown')}: {error}" for error in validate_contract(item))
    return errors


if __name__ == "__main__":
    problems = validate_all()
    if problems:
        print("\n".join(problems))
        raise SystemExit(1)
    print("PASS: 5 first-party metadata-only contracts; no runtime, API, write, transfer, or enrollment enabled.")
