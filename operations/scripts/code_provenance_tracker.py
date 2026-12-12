#!/usr/bin/env python3
"""Read-only, deterministic provenance report builder for DR-DK OS-AI."""
from __future__ import annotations
import argparse
import json
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_PROVENANCE = ROOT / "registry/repository-provenance.json"
DEFAULT_FORK_MAP = ROOT / "inventory/t32-fork-parent-license-map-2026-12-05.json"


def _records(document: dict[str, Any], key: str, label: str) -> list[dict[str, Any]]:
    rows = document.get(key)
    if not isinstance(rows, list) or any(not isinstance(row, dict) for row in rows):
        raise ValueError(f"{label}.{key} must be an array of objects")
    return rows


def _spdx(value: Any) -> str | None:
    if not isinstance(value, str) or not value.strip():
        return None
    normalized = value.strip()
    return None if normalized.casefold() == "noassertion" else normalized


def build_report(provenance: dict[str, Any], fork_map: dict[str, Any]) -> dict[str, Any]:
    """Merge metadata without inferring authorship, legal rights, or promotion permission."""
    if not isinstance(provenance, dict) or not isinstance(fork_map, dict):
        raise ValueError("both input documents must be JSON objects")
    provenance_rows = _records(provenance, "records", "provenance")
    fork_rows = _records(fork_map, "repositories", "fork map")
    merged: dict[str, dict[str, Any]] = {}

    for row in provenance_rows:
        repository = row.get("repository")
        if not isinstance(repository, str) or "/" not in repository:
            raise ValueError("each provenance record needs owner/repository identity")
        key = repository.casefold()
        if key in merged:
            raise ValueError(f"duplicate provenance identity: {repository}")
        classification = row.get("classification", "UNKNOWN")
        if classification not in {"FORK", "FIRST_PARTY_CANDIDATE", "UNKNOWN"}:
            classification = "UNKNOWN"
        merged[key] = {
            "repository": repository,
            "classification": classification,
            "provenance_upstream": row.get("upstream"),
            "provenance_license": _spdx(row.get("license")),
            "provenance_verification": row.get("verification", "NOT_RECORDED"),
            "metadata_row": None,
        }

    seen_metadata: set[str] = set()
    for row in fork_rows:
        repository = row.get("repository")
        if not isinstance(repository, str) or "/" not in repository:
            raise ValueError("each fork metadata row needs owner/repository identity")
        if row.get("fork") is not True:
            raise ValueError(f"fork metadata row is not marked fork=true: {repository}")
        key = repository.casefold()
        if key in seen_metadata:
            raise ValueError(f"duplicate fork metadata identity: {repository}")
        seen_metadata.add(key)
        if key not in merged:
            merged[key] = {
                "repository": repository,
                "classification": "FORK",
                "provenance_upstream": None,
                "provenance_license": None,
                "provenance_verification": "NOT_RECORDED",
                "metadata_row": row,
            }
        else:
            merged[key]["metadata_row"] = row
            if merged[key]["classification"] == "UNKNOWN":
                merged[key]["classification"] = "FORK"

    output_rows = []
    for key in sorted(merged):
        item = merged[key]
        metadata = item["metadata_row"] or {}
        own_license = metadata.get("repository_license") or {}
        parent_license = metadata.get("parent_license") or {}
        metadata_upstream = metadata.get("parent_repository")
        upstream_values = [
            value for value in (item["provenance_upstream"], metadata_upstream)
            if isinstance(value, str) and value.strip()
        ]
        upstream_conflict = len({value.casefold() for value in upstream_values}) > 1
        github_license = _spdx(own_license.get("spdx_id"))
        declared_license = item["provenance_license"]
        license_conflict = bool(
            github_license and declared_license
            and github_license.casefold() != declared_license.casefold()
        )
        flags = []
        if item["classification"] == "FORK" and not upstream_values:
            flags.append("UPSTREAM_NOT_RECORDED")
        if not github_license and not declared_license:
            flags.append("REPOSITORY_LICENSE_UNKNOWN")
        if item["classification"] == "FORK" and _spdx(parent_license.get("spdx_id")) is None:
            flags.append("UPSTREAM_LICENSE_UNKNOWN")
        if upstream_conflict:
            flags.append("UPSTREAM_IDENTITY_CONFLICT")
        if license_conflict:
            flags.append("REPOSITORY_LICENSE_METADATA_CONFLICT")
        if metadata and metadata.get("metadata_status") != "FETCHED":
            flags.append("GITHUB_METADATA_NOT_FETCHED")
        flags.extend([
            "AUTHORSHIP_NOT_ASSESSED",
            "COMMERCIAL_USE_NOT_ASSESSED",
            "SECURITY_REVIEW_NOT_ASSESSED",
        ])
        output_rows.append({
            "repository": item["repository"],
            "classification": item["classification"],
            "upstream_repository": upstream_values[0] if upstream_values else None,
            "upstream_identity_conflict": upstream_conflict,
            "repository_license": {
                "github_spdx_id": github_license,
                "provenance_registry_value": declared_license,
                "metadata_conflict": license_conflict,
                "status": "METADATA_PRESENT" if github_license or declared_license else "UNKNOWN",
            },
            "upstream_license_spdx_id": _spdx(parent_license.get("spdx_id")),
            "metadata_status": metadata.get("metadata_status", "NOT_RECORDED"),
            "provenance_verification": item["provenance_verification"],
            "authorship_review": "NOT_ASSESSED",
            "commercial_use_review": "NOT_ASSESSED",
            "security_review": "NOT_ASSESSED",
            "rights_decision": "NOT_APPROVED",
            "promotion_status": "HOLD",
            "review_flags": flags,
        })

    classes = [row["classification"] for row in output_rows]
    counts = {
        "total_records": len(output_rows),
        "forks": classes.count("FORK"),
        "first_party_candidates": classes.count("FIRST_PARTY_CANDIDATE"),
        "unknown_classification": classes.count("UNKNOWN"),
        "upstream_identity_conflicts": sum(row["upstream_identity_conflict"] for row in output_rows),
        "repository_license_unknown": sum(row["repository_license"]["status"] == "UNKNOWN" for row in output_rows),
        "rights_approved": 0,
        "promoted": 0,
    }
    return {
        "schema_version": "1.0.0",
        "project_code": "DR-TRTT-OPS-001",
        "tracker": "T-37 Code Provenance Tracker",
        "mode": "READ_ONLY_METADATA_REPORT",
        "runtime_enabled": False,
        "source_files": [
            "registry/repository-provenance.json",
            "inventory/t32-fork-parent-license-map-2026-12-05.json",
        ],
        "policy": {
            "github_spdx_metadata_is_legal_clearance": False,
            "authorship_inferred_from_fork_flag": False,
            "commercial_use_approved_automatically": False,
            "source_code_fetched_or_executed": False,
            "rights_approval_required_before_reuse": True,
        },
        "counts": counts,
        "records": output_rows,
    }


def validate_report(report: dict[str, Any]) -> list[str]:
    errors = []
    rows = report.get("records")
    if not isinstance(rows, list):
        return ["records must be an array"]
    names = [row.get("repository") for row in rows if isinstance(row, dict)]
    if len(names) != len(rows) or len(set(name.casefold() for name in names if isinstance(name, str))) != len(rows):
        errors.append("repository identities must be unique strings")
    counts = report.get("counts", {})
    if counts.get("total_records") != len(rows):
        errors.append("counts.total_records does not match records")
    if counts.get("rights_approved") != 0 or counts.get("promoted") != 0:
        errors.append("tracker must never approve rights or promote code")
    if report.get("runtime_enabled") is not False:
        errors.append("runtime_enabled must remain false")
    for row in rows:
        if row.get("rights_decision") != "NOT_APPROVED":
            errors.append(f"{row.get('repository')}: rights decision must remain NOT_APPROVED")
        if row.get("promotion_status") != "HOLD":
            errors.append(f"{row.get('repository')}: promotion status must remain HOLD")
        if row.get("authorship_review") != "NOT_ASSESSED":
            errors.append(f"{row.get('repository')}: authorship must not be inferred")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--provenance", type=Path, default=DEFAULT_PROVENANCE)
    parser.add_argument("--fork-map", type=Path, default=DEFAULT_FORK_MAP)
    parser.add_argument("--output", type=Path, help="Optional output path; default stdout")
    args = parser.parse_args()
    try:
        provenance = json.loads(args.provenance.read_text(encoding="utf-8"))
        fork_map = json.loads(args.fork_map.read_text(encoding="utf-8"))
        report = build_report(provenance, fork_map)
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        print(f"FAIL: {exc}", file=sys.stderr)
        return 2
    errors = validate_report(report)
    if errors:
        print("\n".join(f"FAIL: {error}" for error in errors), file=sys.stderr)
        return 1
    rendered = json.dumps(report, indent=2, ensure_ascii=False) + "\n"
    if args.output:
        args.output.write_text(rendered, encoding="utf-8")
        print(json.dumps({"result": "PASS", "counts": report["counts"]}, sort_keys=True))
    else:
        sys.stdout.write(rendered)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
