#!/usr/bin/env python3
"""Deterministically validate the FORK_FORCE discovery inventory.

This validator is intentionally offline. It does not call GitHub, inspect source
code, change repositories, or activate runtime integrations.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

DEFAULT_INVENTORY = Path(__file__).resolve().parents[2] / "spider-web/fork-force/fork-inventory-2026-12-24.json"
EXPECTED_OWNER = "TRTT-VOYAGE"
EXPECTED_OPERATIONS = ["inspect", "dry_run"]


def validate_inventory(data: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    if not isinstance(data, dict):
        return ["inventory root must be an object"]

    if data.get("schema_version") != "1.0.0":
        errors.append("schema_version must be 1.0.0")
    if data.get("registry_id") != "TRTT-SPIDER-FORK-FORCE-20261224":
        errors.append("registry_id is not the expected FORK_FORCE registry")
    if data.get("owner") != "ABU TAHER":
        errors.append("owner must remain ABU TAHER")

    snapshot = data.get("search_snapshot")
    if not isinstance(snapshot, dict):
        errors.append("search_snapshot must be an object")
        snapshot = {}
    if snapshot.get("owner") != EXPECTED_OWNER:
        errors.append("search_snapshot.owner must be TRTT-VOYAGE")

    inclusive = snapshot.get("inclusive_result_count")
    non_fork = snapshot.get("non_fork_result_count")
    candidates = snapshot.get("fork_candidate_count")
    if not all(isinstance(value, int) and not isinstance(value, bool) and value >= 0
               for value in (inclusive, non_fork, candidates)):
        errors.append("search snapshot counts must be non-negative integers")
        expected = None
    else:
        expected = inclusive - non_fork
        if expected < 0 or candidates != expected:
            errors.append("fork_candidate_count must equal inclusive_result_count minus non_fork_result_count")

    page_sizes = snapshot.get("page_sizes")
    if not isinstance(page_sizes, dict):
        errors.append("search_snapshot.page_sizes must be an object")
    else:
        for key, total in (("inclusive", inclusive), ("non_fork", non_fork)):
            pages = page_sizes.get(key)
            if (not isinstance(pages, list)
                    or any(not isinstance(n, int) or isinstance(n, bool) or n <= 0 for n in pages)
                    or (isinstance(total, int) and sum(pages) != total)):
                errors.append(f"search_snapshot.page_sizes.{key} must be positive page counts summing to its result count")

    counts = data.get("counts")
    if not isinstance(counts, dict):
        errors.append("counts must be an object")
        counts = {}
    rows = data.get("repositories")
    if not isinstance(rows, list):
        errors.append("repositories must be an array")
        rows = []

    if expected is not None and len(rows) != expected:
        errors.append(f"repositories has {len(rows)} rows; expected {expected}")
    if counts.get("fork_candidates") != len(rows):
        errors.append("counts.fork_candidates must equal repositories length")

    names: list[str] = []
    ids: list[int] = []
    public_count = 0
    private_count = 0
    parent_pending = 0
    license_pending = 0

    for index, row in enumerate(rows):
        prefix = f"repositories[{index}]"
        if not isinstance(row, dict):
            errors.append(f"{prefix} must be an object")
            continue
        name = row.get("repository")
        repository_id = row.get("repository_id")
        if not isinstance(name, str) or not name.startswith(EXPECTED_OWNER + "/") or name.count("/") != 1:
            errors.append(f"{prefix}.repository must be a TRTT-VOYAGE/repository name")
        else:
            names.append(name.casefold())
        if not isinstance(repository_id, int) or isinstance(repository_id, bool) or repository_id <= 0:
            errors.append(f"{prefix}.repository_id must be a positive integer")
        else:
            ids.append(repository_id)
        if row.get("fork") is not True:
            errors.append(f"{prefix}.fork must be true")
        visibility = row.get("visibility")
        if visibility == "public":
            public_count += 1
        elif visibility == "private":
            private_count += 1
        else:
            errors.append(f"{prefix}.visibility must be public or private")
        if not isinstance(row.get("default_branch"), str) or not row["default_branch"].strip():
            errors.append(f"{prefix}.default_branch must be a non-empty string")
        if not isinstance(row.get("archived"), bool):
            errors.append(f"{prefix}.archived must be boolean")
        if row.get("parent_identity_status") == "PENDING":
            parent_pending += 1
            if row.get("parent_repository") is not None or row.get("source_repository") is not None:
                errors.append(f"{prefix} cannot claim parent/source identity while status is PENDING")
        if row.get("license_status") == "PENDING":
            license_pending += 1
        if row.get("provenance_status") != "NOT_ASSESSED":
            errors.append(f"{prefix}.provenance_status must remain NOT_ASSESSED")
        if row.get("integration_status") != "DISCOVERY_ONLY":
            errors.append(f"{prefix}.integration_status must remain DISCOVERY_ONLY")
        if row.get("runtime_enabled") is not False:
            errors.append(f"{prefix}.runtime_enabled must remain false")
        if row.get("permitted_operations") != EXPECTED_OPERATIONS:
            errors.append(f"{prefix}.permitted_operations must be exactly {EXPECTED_OPERATIONS}")

    if len(names) != len(set(names)):
        errors.append("repository names must be unique (case-insensitive)")
    if len(ids) != len(set(ids)):
        errors.append("repository IDs must be unique")
    if counts.get("public") != public_count:
        errors.append("counts.public does not reconcile with repository rows")
    if counts.get("private") != private_count:
        errors.append("counts.private does not reconcile with repository rows")
    if counts.get("parent_metadata_pending") != parent_pending:
        errors.append("counts.parent_metadata_pending does not reconcile with repository rows")
    if counts.get("license_metadata_pending") != license_pending:
        errors.append("counts.license_metadata_pending does not reconcile with repository rows")

    boundaries = data.get("boundaries")
    if not isinstance(boundaries, dict):
        errors.append("boundaries must be an object")
        boundaries = {}
    required_boundaries = {
        "inventory_class": "FORK_FORCE",
        "separate_from_104_public_targets": True,
        "runtime_enabled": False,
        "production_activation": False,
        "default_branch_writes": False,
        "repository_code_inspection": "NOT_STARTED",
        "parent_and_source_identity": "PENDING_PER_REPOSITORY",
        "license_and_provenance_review": "PENDING_PER_REPOSITORY",
        "permitted_operations": EXPECTED_OPERATIONS,
    }
    for key, expected_value in required_boundaries.items():
        if boundaries.get(key) != expected_value:
            errors.append(f"boundaries.{key} must equal {expected_value!r}")

    return errors


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--inventory", type=Path, default=DEFAULT_INVENTORY)
    args = parser.parse_args(argv)
    try:
        data = json.loads(args.inventory.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(f"Unable to read inventory: {exc}", file=sys.stderr)
        return 2
    errors = validate_inventory(data)
    if errors:
        for error in errors:
            print(f"FAIL: {error}", file=sys.stderr)
        return 1
    print(f"PASS: FORK_FORCE inventory is internally consistent ({len(data['repositories'])} rows); runtime remains disabled.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
