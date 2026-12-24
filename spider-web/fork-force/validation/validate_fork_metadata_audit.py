#!/usr/bin/env python3
"""Offline contract validator for the FORK_FORCE parent/source/licence audit."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

DEFAULT_AUDIT = Path(__file__).resolve().parents[1] / "evidence" / "parent-source-license-audit-2026-12-24.json"
PERMISSIONS = ["inspect", "dry_run"]


def _licence_status(licence: Any) -> str:
    if licence is None:
        return "PENDING"
    if not isinstance(licence, dict):
        return "INVALID"
    if licence.get("spdx_id") == "NOASSERTION":
        return "UNRESOLVED_NOASSERTION"
    if not licence.get("spdx_id"):
        return "PENDING"
    return "METADATA_PRESENT"


def validate_audit(data: Any) -> list[str]:
    errors: list[str] = []
    if not isinstance(data, dict):
        return ["audit must be a JSON object"]
    if data.get("schema_version") != "1.0.0":
        errors.append("schema_version must be 1.0.0")
    if data.get("task_id") != "DKLP-0113":
        errors.append("task_id must be DKLP-0113")
    if data.get("audit_id") != "TRTT-SPIDER-FORK-FORCE-METADATA-20261224":
        errors.append("audit_id is invalid")
    source = data.get("source_manifest")
    if not isinstance(source, dict) or source.get("rows") != 332:
        errors.append("source_manifest must identify the 332-row source manifest")
    rows = data.get("rows")
    if not isinstance(rows, list) or len(rows) != 332:
        return errors + ["rows must contain exactly 332 records"]
    names: list[str] = []
    ids: list[int] = []
    for i, row in enumerate(rows):
        prefix = f"rows[{i}]"
        if not isinstance(row, dict):
            errors.append(f"{prefix} must be an object")
            continue
        name = row.get("repository")
        if not isinstance(name, str) or not name.startswith("TRTT-VOYAGE/"):
            errors.append(f"{prefix}.repository must be a TRTT-VOYAGE full name")
        else:
            names.append(name)
        rid = row.get("observed_repository_id")
        if isinstance(rid, bool) or not isinstance(rid, int) or rid <= 0:
            errors.append(f"{prefix}.observed_repository_id must be a positive integer")
        else:
            ids.append(rid)
        if row.get("metadata_status") != "FETCHED":
            errors.append(f"{prefix}.metadata_status must be FETCHED")
        if row.get("repository_id_match") is not True:
            errors.append(f"{prefix}.repository_id_match must be true")
        if row.get("fork") is not True or row.get("visibility") != "public":
            errors.append(f"{prefix} must be a public fork")
        if not isinstance(row.get("default_branch"), str) or not row["default_branch"]:
            errors.append(f"{prefix}.default_branch must be present")
        if not isinstance(row.get("archived"), bool):
            errors.append(f"{prefix}.archived must be boolean")
        for relationship in ("parent", "source"):
            rel = row.get(relationship)
            if not isinstance(rel, dict) or not rel.get("full_name") or not isinstance(rel.get("repository_id"), int):
                errors.append(f"{prefix}.{relationship} identity must be present")
        checks = (
            ("repository_license", "repository_license_status"),
            ("parent", "parent_license_status"),
            ("source", "source_license_status"),
        )
        for field, status_field in checks:
            licence = row.get(field) if field == "repository_license" else (row.get(field) or {}).get("license")
            expected = _licence_status(licence)
            if row.get(status_field) != expected:
                errors.append(f"{prefix}.{status_field} must be {expected}")
        if row.get("provenance_status") != "NOT_ASSESSED":
            errors.append(f"{prefix}.provenance_status must remain NOT_ASSESSED")
        if row.get("commercial_rights_status") != "NOT_ASSESSED":
            errors.append(f"{prefix}.commercial_rights_status must remain NOT_ASSESSED")
        if row.get("technical_integration_status") != "NOT_ASSESSED":
            errors.append(f"{prefix}.technical_integration_status must remain NOT_ASSESSED")
        if row.get("runtime_enabled") is not False:
            errors.append(f"{prefix}.runtime_enabled must remain false")
        if row.get("permitted_operations") != PERMISSIONS:
            errors.append(f"{prefix}.permitted_operations must be exactly {PERMISSIONS}")
    if len(names) != len(set(names)):
        errors.append("repository names must be unique")
    if len(ids) != len(set(ids)):
        errors.append("observed repository IDs must be unique")
    counts = data.get("counts")
    if not isinstance(counts, dict):
        errors.append("counts must be an object")
        return errors
    fetched = [r for r in rows if isinstance(r, dict) and r.get("metadata_status") == "FETCHED"]
    expected = {
        "total": 332, "unique_repositories": len(set(names)), "fetched": len(fetched),
        "failed": 332 - len(fetched), "id_match": sum(r.get("repository_id_match") is True for r in fetched),
        "id_mismatch": sum(r.get("repository_id_match") is False for r in fetched),
        "fork_true": sum(r.get("fork") is True for r in fetched),
        "fork_false": sum(r.get("fork") is False for r in fetched),
        "public": sum(r.get("visibility") == "public" for r in fetched),
        "non_public": sum(r.get("visibility") != "public" for r in fetched),
        "archived": sum(r.get("archived") is True for r in fetched),
        "parent_found": sum(isinstance(r.get("parent"), dict) for r in fetched),
        "source_found": sum(isinstance(r.get("source"), dict) for r in fetched),
    }
    for key, value in expected.items():
        if counts.get(key) != value:
            errors.append(f"counts.{key} must equal {value}")
    for field, status_field, count_key in (
        ("repository_license", "repository_license_status", "repository_license"),
        ("parent", "parent_license_status", "parent_license"),
        ("source", "source_license_status", "source_license"),
    ):
        vals = []
        for row in fetched:
            lic = row.get(field) if field == "repository_license" else (row.get(field) or {}).get("license")
            vals.append(_licence_status(lic))
        expected_statuses = {
            "metadata_present": vals.count("METADATA_PRESENT"),
            "unresolved_noassertion": vals.count("UNRESOLVED_NOASSERTION"),
            "pending": vals.count("PENDING"),
        }
        if counts.get(count_key) != expected_statuses:
            errors.append(f"counts.{count_key} does not reconcile with rows")
    boundary = data.get("safety_boundary")
    if not isinstance(boundary, dict):
        errors.append("safety_boundary must be an object")
    else:
        for key in ("forks_modified", "upstreams_modified", "source_code_copied", "source_code_inspected", "default_branch_writes"):
            if boundary.get(key) != 0:
                errors.append(f"safety_boundary.{key} must be zero")
        if boundary.get("runtime_enabled") is not False or boundary.get("production_activation") is not False:
            errors.append("runtime and production activation must remain disabled")
        if boundary.get("provenance_status") != "NOT_ASSESSED" or boundary.get("commercial_rights_status") != "NOT_ASSESSED" or boundary.get("technical_integration_status") != "NOT_ASSESSED":
            errors.append("provenance, rights and integration must remain NOT_ASSESSED")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--audit", type=Path, default=DEFAULT_AUDIT)
    args = parser.parse_args()
    try:
        data = json.loads(args.audit.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(f"ERROR: cannot read audit: {exc}", file=sys.stderr)
        return 2
    errors = validate_audit(data)
    if errors:
        print("\n".join(f"FAIL: {error}" for error in errors), file=sys.stderr)
        return 1
    print("PASS: 332/332 fork metadata rows reconcile; safety boundaries remain intact.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
