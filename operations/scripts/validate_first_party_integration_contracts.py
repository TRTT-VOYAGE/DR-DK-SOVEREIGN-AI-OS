"""Offline validator for first-party metadata-only integration contracts."""
from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
CONTRACT_DIR = ROOT / "governance" / "contracts" / "first-party"
SCHEMA_PATH = ROOT / "governance" / "schemas" / "first-party-integration-contract.schema.json"
OBSERVATION_PATH = ROOT / "governance" / "registry" / "metadata-observations" / "drdk-api-001-command-center.json"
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



OBSERVATION_REQUIRED = {
    "schema_version", "observation_id", "proposal_id", "contract_id",
    "contract_path", "contract_blob_sha", "repository", "repository_id",
    "private", "visibility", "default_branch", "archived", "branch",
    "observed_main_sha", "probe_status", "workflow_run_id", "workflow_url",
    "verified_on", "authentication", "request_methods", "request_paths",
    "reconciliation_status", "enrollment_status", "runtime_enabled",
}
OBSERVED_REPOSITORY = "TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-"
OBSERVED_REPOSITORY_ID = 1471727658
OBSERVED_MAIN_SHA = "61df64eeb9a44956389ddc7aacac6ca267694e73"
OBSERVED_PATHS = [
    f"/repos/{OBSERVED_REPOSITORY}",
    f"/repos/{OBSERVED_REPOSITORY}/branches/main",
]


def _git_blob_sha(path: Path) -> str:
    """Return the Git blob SHA for the exact contract bytes."""
    content = path.read_bytes()
    header = f"blob {len(content)}\0".encode("utf-8")
    return hashlib.sha1(header + content).hexdigest()


def validate_observation(item: dict[str, Any], contracts: list[dict[str, Any]]) -> list[str]:
    """Validate a captured public probe result against its immutable registry contract.

    This is an offline reconciliation step. It never calls GitHub or changes the
    contract. A changed source SHA is recorded as STALE, never silently re-pinned.
    """
    errors: list[str] = []
    missing = OBSERVATION_REQUIRED - item.keys()
    unknown = item.keys() - OBSERVATION_REQUIRED
    errors.extend(f"observation missing field: {key}" for key in sorted(missing))
    errors.extend(f"observation unexpected field: {key}" for key in sorted(unknown))
    if missing or unknown:
        return errors

    if item["schema_version"] != "1.0" or item["observation_id"] != "DRDK-OBS-001":
        errors.append("unexpected observation identity")
    if item["proposal_id"] != "DRDK-API-001" or item["contract_id"] != "DRDK-FPI-002":
        errors.append("observation must reference DRDK-API-001 and DRDK-FPI-002")
    if item["contract_path"] != "contracts/first-party/drdk-fpi-002.json":
        errors.append("unexpected contract path")
    contract = next((x for x in contracts if x.get("contract_id") == "DRDK-FPI-002"), None)
    if contract is None:
        errors.append("referenced Command Center contract is missing")
        return errors

    if item["contract_blob_sha"] != _git_blob_sha(CONTRACT_DIR / "drdk-fpi-002.json"):
        errors.append("contract blob SHA does not match the immutable registry contract")
    for field in ("repository", "repository_id", "visibility", "default_branch"):
        if item[field] != contract[field]:
            errors.append(f"observed {field} does not match DRDK-FPI-002")
    if item["repository"] != OBSERVED_REPOSITORY or item["repository_id"] != OBSERVED_REPOSITORY_ID:
        errors.append("observation repository identity is not the approved public Command Center")
    if item["private"] is not False or item["visibility"] != "public":
        errors.append("private repository observations are forbidden")
    if item["default_branch"] != "main" or item["branch"] != "main":
        errors.append("only the public main branch may be observed")
    if item["archived"] is not False:
        errors.append("archived repositories are not eligible for this observation")
    if not isinstance(item["observed_main_sha"], str) or not re.fullmatch(r"[0-9a-f]{40}", item["observed_main_sha"]):
        errors.append("observed_main_sha must be a full lowercase Git SHA")
    if item["observed_main_sha"] != OBSERVED_MAIN_SHA:
        errors.append("observation SHA does not match the verified Step 3 result")
    if item["probe_status"] != "PASS":
        errors.append("live public probe evidence must be PASS")
    if type(item["workflow_run_id"]) is not int or item["workflow_run_id"] < 1:
        errors.append("workflow_run_id must be a positive integer")
    expected_url = f"https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/{item['workflow_run_id']}"
    if item["workflow_url"] != expected_url:
        errors.append("workflow URL must match the recorded run ID")
    if not isinstance(item["verified_on"], str) or not re.fullmatch(r"20[0-9]{2}-[0-9]{2}-[0-9]{2}", item["verified_on"]):
        errors.append("verified_on must be an ISO calendar date")
    if item["authentication"] != "none":
        errors.append("public-only probe must remain unauthenticated")
    if item["request_methods"] != ["GET"] or item["request_paths"] != OBSERVED_PATHS:
        errors.append("observation must contain only the two approved GET paths")
    if item["enrollment_status"] != "not_enrolled" or item["runtime_enabled"] is not False:
        errors.append("observation cannot enroll or enable a runtime")
    if contract["allowed_api_methods"] != [] or contract["allowed_endpoints"] != []:
        errors.append("observation cannot grant API methods or endpoints")
    if contract["allowed_operations"] != ["registry_reference"]:
        errors.append("observation cannot broaden registry operations")

    expected_status = "MATCH" if item["observed_main_sha"] == contract["inspected_main_sha"] else "STALE"
    if item["reconciliation_status"] != expected_status:
        errors.append(f"reconciliation_status must be {expected_status} against the pinned contract SHA")
    return errors


def load_observation() -> dict[str, Any]:
    value = json.loads(OBSERVATION_PATH.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError("metadata observation must be a JSON object")
    return value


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
    try:
        observation = load_observation()
        errors.extend(f"DRDK-OBS-001: {error}" for error in validate_observation(observation, contracts))
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        errors.append(f"cannot load metadata observation: {exc}")
    return errors


if __name__ == "__main__":
    problems = validate_all()
    if problems:
        print("\n".join(problems))
        raise SystemExit(1)
    print("PASS: 5 first-party metadata-only contracts; no runtime, API, write, transfer, or enrollment enabled.")
