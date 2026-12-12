#!/usr/bin/env python3
"""Read-only public GitHub repository metadata adapter for DR-DK SOVEREIGN AI OS.

Only performs one unauthenticated GET /repos/{owner}/{repo} request.
It does not read repository contents, use credentials, or expose write methods.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

REPOSITORY_RE = re.compile(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")


class AdapterError(ValueError):
    """Raised when a contract or remote metadata fails validation."""


def load_contract(path: str | Path) -> dict:
    try:
        contract = json.loads(Path(path).read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise AdapterError(f"Cannot load capability contract: {exc}") from exc
    if not isinstance(contract, dict):
        raise AdapterError("Capability contract must be a JSON object")
    required = ("schema_version", "project_code", "repository", "runtime_enabled",
                "allowed_operations", "allowed_api_methods", "safety")
    missing = [key for key in required if key not in contract]
    if missing:
        raise AdapterError("Contract missing required fields: " + ", ".join(missing))
    if contract["schema_version"] != 1 or contract["project_code"] != "DR-TRTT-OPS-001":
        raise AdapterError("Unsupported contract schema or project code")
    if not isinstance(contract["repository"], str) or not REPOSITORY_RE.fullmatch(contract["repository"]):
        raise AdapterError("Contract repository must be an exact owner/name identifier")
    if contract["runtime_enabled"] is not False:
        raise AdapterError("Runtime must remain explicitly disabled")
    if "inspect_metadata" not in contract["allowed_operations"]:
        raise AdapterError("Contract does not allow metadata inspection")
    if contract["allowed_api_methods"] != ["GET"]:
        raise AdapterError("Only the GET method is supported")
    safety = contract["safety"]
    required_gates = ("writes", "secrets", "publishing", "deployment", "deletion", "force_push")
    if not isinstance(safety, dict) or any(safety.get(key) is not False for key in required_gates):
        raise AdapterError("All safety gates must exist and be explicitly false")
    if contract.get("enrollment_status") not in ("not_enrolled", "owner_approved"):
        raise AdapterError("Invalid enrollment status")
    return contract


def fetch_repository_metadata(contract: dict, opener=None) -> dict:
    """Fetch allowlisted public metadata; no auth header or write verb is possible."""
    if contract.get("runtime_enabled") is not False:
        raise AdapterError("Runtime must remain disabled")
    repository = contract.get("repository", "")
    if not isinstance(repository, str) or not REPOSITORY_RE.fullmatch(repository):
        raise AdapterError("Invalid repository identifier")
    allowed = contract.get("allowed_endpoints", [])
    expected_endpoint = "/repos/" + repository
    if allowed != [expected_endpoint]:
        raise AdapterError("Contract endpoint must exactly match its repository")
    request = Request(
        "https://api.github.com" + expected_endpoint,
        headers={
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "DR-DK-Sovereign-ReadOnly-Adapter/1.0"
        },
        method="GET"
    )
    try:
        response_opener = opener or urlopen
        with response_opener(request, timeout=10) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except (HTTPError, URLError, TimeoutError, OSError, json.JSONDecodeError) as exc:
        raise AdapterError(f"GitHub metadata request failed: {exc}") from exc
    if payload.get("full_name", "").casefold() != repository.casefold():
        raise AdapterError("GitHub response identity does not match the contract")
    return {
        "project_code": contract["project_code"],
        "repository": payload["full_name"],
        "repository_id": payload.get("id"),
        "default_branch": payload.get("default_branch"),
        "visibility": payload.get("visibility"),
        "archived": payload.get("archived"),
        "decision": "READ_ONLY_METADATA_FETCHED",
        "request_method": "GET",
        "target_write_performed": False,
        "secrets_accessed": False,
        "publishing_or_deployment_performed": False,
        "runtime_enabled": False
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--contract", required=True, help="Path to a reviewed capability contract JSON file")
    args = parser.parse_args()
    try:
        contract = load_contract(args.contract)
        result = fetch_repository_metadata(contract)
    except AdapterError as exc:
        print(json.dumps({"decision": "REJECTED", "reason": str(exc)}, indent=2))
        return 2
    print(json.dumps(result, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
