#!/usr/bin/env python3
"""Build a metadata-only parent/licence map for the T-31 fork inventory.

Reads public GitHub repository metadata only. Never fetches source code, secrets,
issues, Actions logs, settings, or upstream content.
"""
from __future__ import annotations

import concurrent.futures
import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INVENTORY_PATH = ROOT / "inventory/t31-github-owner-inventory-2026-12-05.json"
OUTPUT_PATH = ROOT / "inventory/t32-fork-parent-license-map-2026-12-05.json"
API_VERSION = "2022-11-28"


def license_fields(value: dict | None) -> dict:
    value = value or {}
    return {
        "spdx_id": value.get("spdx_id"),
        "name": value.get("name"),
        "url": value.get("url"),
    }


def normalize_repository_metadata(repository: str, inventory_id: int, data: dict) -> dict:
    parent = data.get("parent") or {}
    source = data.get("source") or {}
    own_license = license_fields(data.get("license"))
    parent_license = license_fields(parent.get("license"))
    return {
        "repository": repository,
        "repository_id": data.get("id", inventory_id),
        "fork": data.get("fork") is True,
        "visibility": data.get("visibility"),
        "default_branch": data.get("default_branch"),
        "parent_repository": parent.get("full_name"),
        "parent_html_url": parent.get("html_url"),
        "parent_default_branch": parent.get("default_branch"),
        "source_repository": source.get("full_name"),
        "repository_license": own_license,
        "parent_license": parent_license,
        "metadata_status": "FETCHED",
        "source_authorship": "NOT_ASSESSED",
        "commercial_use_review": "NOT_ASSESSED",
    }


def failed_row(repository: str, inventory_id: int, status: str, message: str) -> dict:
    return {
        "repository": repository,
        "repository_id": inventory_id,
        "fork": True,
        "parent_repository": None,
        "repository_license": license_fields(None),
        "parent_license": license_fields(None),
        "metadata_status": status,
        "error": message,
        "source_authorship": "NOT_ASSESSED",
        "commercial_use_review": "NOT_ASSESSED",
    }


def fetch_repository_metadata(repository: str, inventory_id: int, token: str) -> dict:
    url = f"https://api.github.com/repos/{repository}"
    headers = {
        "Accept": "application/vnd.github+json",
        "Authorization": f"Bearer {token}",
        "X-GitHub-Api-Version": API_VERSION,
        "User-Agent": "DR-DK-T32-Metadata-Audit",
    }
    for attempt in range(4):
        request = urllib.request.Request(url, headers=headers, method="GET")
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                data = json.loads(response.read().decode("utf-8"))
            return normalize_repository_metadata(repository, inventory_id, data)
        except urllib.error.HTTPError as exc:
            if exc.code in (403, 429) and attempt < 3:
                retry_after = exc.headers.get("Retry-After")
                reset_at = exc.headers.get("X-RateLimit-Reset")
                if retry_after:
                    wait = min(60, max(1, int(retry_after)))
                elif exc.headers.get("X-RateLimit-Remaining") == "0" and reset_at:
                    wait = min(60, max(1, int(reset_at) - int(time.time()) + 1))
                else:
                    wait = min(30, 2 ** (attempt + 1))
                time.sleep(wait)
                continue
            return failed_row(repository, inventory_id, "FETCH_FAILED", f"GitHub API HTTP {exc.code}")
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
            if attempt < 3:
                time.sleep(min(15, 2 ** attempt))
                continue
            return failed_row(repository, inventory_id, "FETCH_FAILED", type(exc).__name__)
    return failed_row(repository, inventory_id, "FETCH_FAILED", "Retry limit exhausted")


def build_map(inventory: dict, token: str) -> dict:
    forks = [item for item in inventory.get("repositories", []) if item.get("fork") is True]
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
        futures = [
            executor.submit(fetch_repository_metadata, item["repository"], item["repository_id"], token)
            for item in forks
        ]
        rows = [future.result() for future in futures]
    rows.sort(key=lambda row: row["repository"].casefold())
    fetched = [row for row in rows if row["metadata_status"] == "FETCHED"]
    failed = [row for row in rows if row["metadata_status"] != "FETCHED"]
    own_licences = [row for row in fetched if row["repository_license"]["spdx_id"] not in (None, "NOASSERTION")]
    parent_licences = [row for row in fetched if row["parent_license"]["spdx_id"] not in (None, "NOASSERTION")]
    return {
        "schema_version": "1.1",
        "project_code": "DR-TRTT-OPS-001",
        "system": "DR-DK SOVEREIGN AI OS",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "source_inventory": "inventory/t31-github-owner-inventory-2026-12-05.json",
        "scope": "Authenticated metadata-only GET /repos/{owner}/{repo} for T-31 records marked fork=true. No upstream code, issues, workflows, secrets, or settings inspected.",
        "counts": {
            "expected_forks": len(forks),
            "records": len(rows),
            "metadata_fetched": len(fetched),
            "metadata_failed": len(failed),
            "parent_identity_returned": sum(bool(row.get("parent_repository")) for row in fetched),
            "repository_license_spdx_present": len(own_licences),
            "parent_license_spdx_present": len(parent_licences),
            "metadata_pending": len(failed),
        },
        "limitations": [
            "GitHub licence metadata is not a legal opinion.",
            "NOASSERTION or null does not establish that a repository is unlicensed or unusable; manual provenance/licence review is required.",
            "Parent identity does not prove original authorship, permission, or commercial-use rights.",
            "No fork source code was inspected or modified; all repositories remain discovery-only and runtime disabled.",
        ],
        "repositories": rows,
    }


def main() -> int:
    token = os.environ.get("GITHUB_TOKEN")
    if not token:
        print("GITHUB_TOKEN is required; no unauthenticated fallback is attempted.", file=sys.stderr)
        return 2
    inventory = json.loads(INVENTORY_PATH.read_text(encoding="utf-8"))
    result = build_map(inventory, token)
    OUTPUT_PATH.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(result["counts"], sort_keys=True))
    return 0 if result["counts"]["records"] == result["counts"]["expected_forks"] else 3


if __name__ == "__main__":
    raise SystemExit(main())
