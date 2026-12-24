#!/usr/bin/env python3
"""Deterministic, offline validation for the FORK_FORCE discovery manifest."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

MANIFEST_PATH = Path(__file__).resolve().parents[1] / "fork-inventory-2026-12-24.json"
EXPECTED_PERMISSIONS = ["inspect", "dry_run"]


def validate_manifest(data: Any) -> list[str]:
    """Return all contract violations without network or repository access."""
    errors: list[str] = []
    if not isinstance(data, dict):
        return ["manifest must be a JSON object"]

    required_top = {
        "schema_version", "registry_id", "owner", "generated_at", "scope",
        "search_snapshot", "counts", "boundaries", "repositories",
    }
    missing = sorted(required_top - data.keys())
    extra = sorted(data.keys() - required_top)
    if missing:
        errors.append(f"missing top-level keys: {', '.join(missing)}")
    if extra:
        errors.append(f"unexpected top-level keys: {', '.join(extra)}")

    if data.get("schema_version") != "1.0.0":
        errors.append("schema_version must be '1.0.0'")
    if data.get("registry_id") != "TRTT-SPIDER-FORK-FORCE-20261224":
        errors.append("registry_id must be 'TRTT-SPIDER-FORK-FORCE-20261224'")
    if data.get("owner") != "ABU TAHER":
        errors.append("owner must be 'ABU TAHER'")
    if not isinstance(data.get("generated_at"), str) or not data["generated_at"]:
        errors.append("generated_at must be a non-empty timestamp string")
    if not isinstance(data.get("scope"), str) or not data["scope"]:
        errors.append("scope must be a non-empty string")

    snapshot = data.get("search_snapshot")
    if not isinstance(snapshot, dict):
        errors.append("search_snapshot must be an object")
        snapshot = {}
    expected_snapshot = {
        "owner": "TRTT-VOYAGE",
        "inclusive_query": "user:TRTT-VOYAGE fork:true",
        "inclusive_result_count": 438,
        "non_fork_query": "user:TRTT-VOYAGE fork:false",
        "non_fork_result_count": 106,
        "fork_candidate_count": 332,
    }
    for key, expected in expected_snapshot.items():
        if snapshot.get(key) != expected:
            errors.append(f"search_snapshot.{key} must equal {expected!r}")
    page_sizes = snapshot.get("page_sizes")
    if not isinstance(page_sizes, dict):
        errors.append("search_snapshot.page_sizes must be an object")
    else:
        if page_sizes.get("inclusive") != [100, 100, 100, 100, 38]:
            errors.append("inclusive page sizes do not match the recorded search snapshot")
        if page_sizes.get("non_fork") != [100, 6]:
            errors.append("non_fork page sizes do not match the recorded search snapshot")
        if sum(page_sizes.get("inclusive", [])) != snapshot.get("inclusive_result_count"):
            errors.append("inclusive page sizes do not sum to inclusive_result_count")
        if sum(page_sizes.get("non_fork", [])) != snapshot.get("non_fork_result_count"):
            errors.append("non_fork page sizes do not sum to non_fork_result_count")

    counts = data.get("counts")
    if not isinstance(counts, dict):
        errors.append("counts must be an object")
        counts = {}
    expected_counts = {
        "fork_candidates": 332,
        "public": 332,
        "private": 0,
        "parent_metadata_pending": 332,
        "license_metadata_pending": 332,
    }
    for key, expected in expected_counts.items():
        if counts.get(key) != expected:
            errors.append(f"counts.{key} must equal {expected}")

    boundaries = data.get("boundaries")
    if not isinstance(boundaries, dict):
        errors.append("boundaries must be an object")
        boundaries = {}
    expected_boundaries = {
        "inventory_class": "FORK_FORCE",
        "separate_from_104_public_targets": True,
        "repository_code_inspection": "NOT_STARTED",
        "parent_and_source_identity": "PENDING_PER_REPOSITORY",
        "license_and_provenance_review": "PENDING_PER_REPOSITORY",
        "runtime_enabled": False,
        "production_activation": False,
        "default_branch_writes": False,
        "permitted_operations": EXPECTED_PERMISSIONS,
    }
    for key, expected in expected_boundaries.items():
        if boundaries.get(key) != expected:
            errors.append(f"boundaries.{key} must equal {expected!r}")

    rows = data.get("repositories")
    if not isinstance(rows, list):
        errors.append("repositories must be an array")
        return errors
    if len(rows) != 332:
        errors.append(f"repositories must contain 332 rows; found {len(rows)}")

    names: list[str] = []
    ids: list[int] = []
    public_count = 0
    private_count = 0
    parent_pending = 0
    license_pending = 0
    row_keys = {
        "repository", "repository_id", "fork", "visibility", "default_branch",
        "archived", "parent_repository", "source_repository",
        "parent_identity_status", "license_status", "provenance_status",
        "integration_status", "runtime_enabled", "permitted_operations",
    }
    for index, row in enumerate(rows):
        prefix = f"repositories[{index}]"
        if not isinstance(row, dict):
            errors.append(f"{prefix} must be an object")
            continue
        missing_row = sorted(row_keys - row.keys())
        extra_row = sorted(row.keys() - row_keys)
        if missing_row:
            errors.append(f"{prefix} missing keys: {', '.join(missing_row)}")
        if extra_row:
            errors.append(f"{prefix} unexpected keys: {', '.join(extra_row)}")

        name = row.get("repository")
        if not isinstance(name, str) or not name.startswith("TRTT-VOYAGE/") or len(name) <= len("TRTT-VOYAGE/"):
            errors.append(f"{prefix}.repository must be a TRTT-VOYAGE repository full name")
        else:
            names.append(name)

        repository_id = row.get("repository_id")
        if isinstance(repository_id, bool) or not isinstance(repository_id, int) or repository_id <= 0:
            errors.append(f"{prefix}.repository_id must be a positive integer")
        else:
            ids.append(repository_id)

        if row.get("fork") is not True:
            errors.append(f"{prefix}.fork must remain true")
        visibility = row.get("visibility")
        if visibility == "public":
            public_count += 1
        elif visibility == "private":
            private_count += 1
        else:
            errors.append(f"{prefix}.visibility must be public or private")
        if not isinstance(row.get("default_branch"), str) or not row["default_branch"]:
            errors.append(f"{prefix}.default_branch must be a non-empty string")
        if not isinstance(row.get("archived"), bool):
            errors.append(f"{prefix}.archived must be a boolean")

        if row.get("parent_repository") is None:
            parent_pending += 1
        elif not isinstance(row.get("parent_repository"), str) or not row["parent_repository"]:
            errors.append(f"{prefix}.parent_repository must be null or a non-empty string")
        if row.get("source_repository") is not None and (
            not isinstance(row.get("source_repository"), str) or not row["source_repository"]
        ):
            errors.append(f"{prefix}.source_repository must be null or a non-empty string")
        if row.get("parent_identity_status") != "PENDING":
            errors.append(f"{prefix}.parent_identity_status must remain PENDING")
        if row.get("license_status") != "PENDING":
            errors.append(f"{prefix}.license_status must remain PENDING")
        if row.get("provenance_status") != "NOT_ASSESSED":
            errors.append(f"{prefix}.provenance_status must remain NOT_ASSESSED")
        if row.get("integration_status") != "DISCOVERY_ONLY":
            errors.append(f"{prefix}.integration_status must remain DISCOVERY_ONLY")
        if row.get("runtime_enabled") is not False:
            errors.append(f"{prefix}.runtime_enabled must remain false")
        if row.get("permitted_operations") != EXPECTED_PERMISSIONS:
            errors.append(f"{prefix}.permitted_operations must be exactly {EXPECTED_PERMISSIONS!r}")
        if row.get("license_status") == "PENDING":
            license_pending += 1

    if len(names) != len(set(names)):
        errors.append("repository full names must be unique")
    if len(ids) != len(set(ids)):
        errors.append("repository IDs must be unique")
    if names != sorted(names):
        errors.append("repository rows must be sorted by repository full name")
    if public_count != counts.get("public"):
        errors.append("public row count does not match counts.public")
    if private_count != counts.get("private"):
        errors.append("private row count does not match counts.private")
    if parent_pending != counts.get("parent_metadata_pending"):
        errors.append("parent metadata pending count does not match repository rows")
    if license_pending != counts.get("license_metadata_pending"):
        errors.append("licence metadata pending count does not match repository rows")
    if len(rows) != snapshot.get("fork_candidate_count"):
        errors.append("repository row count does not match search_snapshot.fork_candidate_count")
    if snapshot.get("inclusive_result_count", 0) - snapshot.get("non_fork_result_count", 0) != len(rows):
        errors.append("inclusive minus non-fork search results does not equal repository row count")
    if public_count + private_count != len(rows):
        errors.append("public and private row counts do not equal total rows")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", type=Path, default=MANIFEST_PATH)
    args = parser.parse_args()
    try:
        data = json.loads(args.manifest.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(f"ERROR: cannot read manifest: {exc}", file=sys.stderr)
        return 2

    errors = validate_manifest(data)
    if errors:
        for error in errors:
            print(f"ERROR: {error}", file=sys.stderr)
        print(f"FORK_FORCE validation failed with {len(errors)} error(s).", file=sys.stderr)
        return 1
    print("PASS: FORK_FORCE manifest is internally consistent and remains discovery-only.")
    print("PASS: 438 inclusive - 106 non-fork = 332 fork candidates.")
    print("PASS: 332 unique public fork rows; parent/licence/provenance remain pending.")
    print("PASS: runtime disabled; production activation and default-branch writes prohibited.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
