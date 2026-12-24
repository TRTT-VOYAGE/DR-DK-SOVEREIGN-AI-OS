#!/usr/bin/env python3
"""Validate the Diamond King Engine Mother PR index without network access."""
from __future__ import annotations

import argparse
import json
import re
from datetime import date
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_INDEX = ROOT / "docs/fleet/diamond-king-engine-mother-index.json"
SHA_RE = re.compile(r"^[0-9a-f]{40}$")
OWNER_RE = re.compile(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")


def _positive_int(value: Any) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and value > 0


def _non_negative_int(value: Any) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and value >= 0


def _https_url(value: Any) -> bool:
    return isinstance(value, str) and value.startswith("https://") and " " not in value


def validate(index: Any) -> list[str]:
    """Return all detectable contract violations; never mutate the supplied data."""
    errors: list[str] = []
    if not isinstance(index, dict):
        return ["index must be an object"]

    required = (
        "schema_version", "index_id", "owner", "assistant", "control_repository",
        "parent_mother_pr", "snapshot_at", "scope_note", "inventory_snapshot",
        "totals", "relationship_boundary", "records",
    )
    for key in required:
        if key not in index:
            errors.append(f"missing required top-level field: {key}")
    if errors:
        return errors

    if index["schema_version"] != "1.0.0":
        errors.append("schema_version must equal 1.0.0")
    if index["owner"] != "ABU TAHER":
        errors.append("owner identity must remain ABU TAHER")
    if index["assistant"] != "DIAMOND KING ASSISTANT":
        errors.append("assistant identity must remain DIAMOND KING ASSISTANT")
    if not isinstance(index["index_id"], str) or not index["index_id"].strip():
        errors.append("index_id must be a non-empty string")
    if not isinstance(index["control_repository"], str) or not OWNER_RE.fullmatch(index["control_repository"]):
        errors.append("control_repository must be owner-qualified")
    if not _https_url(index["parent_mother_pr"]):
        errors.append("parent_mother_pr must be an HTTPS URL")
    if not isinstance(index["scope_note"], str) or not index["scope_note"].strip():
        errors.append("scope_note must be non-empty")
    try:
        if not isinstance(index["snapshot_at"], str):
            raise ValueError
        date.fromisoformat(index["snapshot_at"])
    except (TypeError, ValueError):
        errors.append("snapshot_at must be an ISO-8601 calendar date")

    inventory = index["inventory_snapshot"]
    if not isinstance(inventory, dict):
        errors.append("inventory_snapshot must be an object")
        inventory = {}
    for key in ("accessible_repositories", "public", "private", "target_public_repositories"):
        if not _non_negative_int(inventory.get(key)):
            errors.append(f"inventory_snapshot.{key} must be a non-negative integer")
    if all(_non_negative_int(inventory.get(k)) for k in ("accessible_repositories", "public", "private")):
        if inventory["accessible_repositories"] != inventory["public"] + inventory["private"]:
            errors.append("accessible_repositories must equal public plus private")
    if inventory.get("complete_fleet_reconciliation") != "VERIFIED" and inventory.get("target_completion") == "VERIFIED":
        errors.append("target_completion cannot be VERIFIED before complete fleet reconciliation")
    if inventory.get("complete_fleet_reconciliation") not in ("VERIFIED", "NOT VERIFIED"):
        errors.append("complete_fleet_reconciliation must use an explicit evidence state")

    boundary = index["relationship_boundary"]
    if not isinstance(boundary, dict):
        errors.append("relationship_boundary must be an object")
        boundary = {}
    for key in ("technical_dependencies", "api_integrations", "runtime_integrations", "deployments"):
        if boundary.get(key) not in ("VERIFIED", "NOT VERIFIED", "NOT TESTED", "BLOCKED"):
            errors.append(f"relationship_boundary.{key} must use an explicit evidence state")

    records = index["records"]
    if not isinstance(records, list) or not records:
        errors.append("records must be a non-empty array")
        records = []
    names: list[str] = []
    ids: list[int] = []
    states: list[str] = []
    for position, record in enumerate(records):
        prefix = f"records[{position}]"
        if not isinstance(record, dict):
            errors.append(f"{prefix} must be an object")
            continue
        repository = record.get("repository")
        pr = record.get("mother_pr")
        scope = record.get("scope")
        evidence = record.get("evidence")
        if not all(isinstance(value, dict) for value in (repository, pr, scope, evidence)):
            errors.append(f"{prefix} requires repository, mother_pr, scope and evidence objects")
            continue

        name = repository.get("full_name")
        repo_id = repository.get("repository_id")
        if not isinstance(name, str) or not OWNER_RE.fullmatch(name):
            errors.append(f"{prefix}.repository.full_name must be owner-qualified")
        else:
            names.append(name.casefold())
        if not _positive_int(repo_id):
            errors.append(f"{prefix}.repository.repository_id must be a positive integer")
        else:
            ids.append(repo_id)
        if repository.get("visibility") not in ("public", "private"):
            errors.append(f"{prefix}.repository.visibility must be public or private")
        if not isinstance(repository.get("default_branch"), str) or not repository["default_branch"].strip():
            errors.append(f"{prefix}.repository.default_branch must be non-empty")

        fork_value = repository.get("fork")
        upstream = repository.get("upstream_repository")
        licence = record.get("licence")
        provenance = record.get("provenance")
        source_reuse = record.get("source_reuse")
        if fork_value is not None and not isinstance(fork_value, bool):
            errors.append(f"{prefix}.repository.fork must be boolean when present")
        if fork_value is True:
            if not isinstance(upstream, str) or not OWNER_RE.fullmatch(upstream):
                errors.append(f"{prefix}.repository.upstream_repository must be owner-qualified for forks")
            elif isinstance(name, str) and upstream.casefold() == name.casefold():
                errors.append(f"{prefix}.repository.upstream_repository must differ from the fork")
            if not isinstance(licence, str) or not licence.strip():
                errors.append(f"{prefix}.licence must be explicit for forks")
            if not isinstance(provenance, str) or not provenance.strip():
                errors.append(f"{prefix}.provenance must be explicit for forks")
            if source_reuse not in ("NOT APPROVED", "BLOCKED"):
                errors.append(f"{prefix}.source_reuse must be NOT APPROVED or BLOCKED for forks")
        elif upstream is not None:
            errors.append(f"{prefix}.repository.upstream_repository requires repository.fork=true")
        if source_reuse is not None and source_reuse not in ("NOT APPROVED", "BLOCKED"):
            errors.append(f"{prefix}.source_reuse has an invalid evidence state")

        number = pr.get("number")
        state = pr.get("state")
        if not _positive_int(number):
            errors.append(f"{prefix}.mother_pr.number must be a positive integer")
        if state not in ("open", "merged", "closed"):
            errors.append(f"{prefix}.mother_pr.state is invalid")
        else:
            states.append(state)
        if not isinstance(pr.get("title"), str) or not pr["title"].strip():
            errors.append(f"{prefix}.mother_pr.title must be non-empty")
        if not isinstance(pr.get("head_branch"), str) or not pr["head_branch"].strip():
            errors.append(f"{prefix}.mother_pr.head_branch must be non-empty")
        if not isinstance(pr.get("head_sha"), str) or not SHA_RE.fullmatch(pr["head_sha"]):
            errors.append(f"{prefix}.mother_pr.head_sha must be a 40-character lowercase SHA")
        url = pr.get("url")
        if not _https_url(url) or (isinstance(name, str) and isinstance(number, int) and f"github.com/{name}/pull/{number}" not in url):
            errors.append(f"{prefix}.mother_pr.url must point to its exact repository and PR number")
        merge_sha = pr.get("merge_commit_sha")
        if state == "merged" and (not isinstance(merge_sha, str) or not SHA_RE.fullmatch(merge_sha)):
            errors.append(f"{prefix}.mother_pr.merge_commit_sha is required for merged PRs")
        if state != "merged" and merge_sha is not None:
            errors.append(f"{prefix}.mother_pr.merge_commit_sha must be absent unless merged")

        paths = scope.get("changed_paths")
        if not isinstance(paths, list) or not paths or any(
            not isinstance(path, str) or not path.strip() or path.startswith("/") or
            "\\" in path or ".." in Path(path).parts
            for path in (paths if isinstance(paths, list) else [])
        ):
            errors.append(f"{prefix}.scope.changed_paths must contain safe relative paths")
        if scope.get("relationship") != "portfolio_metadata_only":
            errors.append(f"{prefix}.scope.relationship must remain portfolio_metadata_only")
        if scope.get("technical_dependency") != "NOT VERIFIED":
            errors.append(f"{prefix}.scope.technical_dependency must remain NOT VERIFIED")

        for key in ("workflow_runs", "commit_statuses", "reviews"):
            if not isinstance(evidence.get(key), list):
                errors.append(f"{prefix}.evidence.{key} must be an array")
        for key in ("readme", "duplicate_search", "automated_tests", "branch_protection"):
            if not isinstance(evidence.get(key), str) or not evidence[key].strip():
                errors.append(f"{prefix}.evidence.{key} must be an explicit evidence label")

    if len(set(names)) != len(names):
        errors.append("duplicate repository full_name values found")
    if len(set(ids)) != len(ids):
        errors.append("duplicate repository_id values found")

    totals = index["totals"]
    if not isinstance(totals, dict):
        errors.append("totals must be an object")
    else:
        expected = {
            "mother_prs": len(records),
            "merged": states.count("merged"),
            "open": states.count("open"),
            "closed_unmerged": states.count("closed"),
        }
        for key, actual in expected.items():
            if totals.get(key) != actual:
                errors.append(f"totals.{key} must equal the record-derived value {actual}")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("index", nargs="?", type=Path, default=DEFAULT_INDEX)
    args = parser.parse_args()
    try:
        payload = json.loads(args.index.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(json.dumps({"decision": "REJECTED", "errors": [str(exc)]}, indent=2))
        return 2
    errors = validate(payload)
    if errors:
        print(json.dumps({"decision": "REJECTED", "errors": errors}, indent=2))
        return 1
    print(json.dumps({"decision": "VALIDATED", "records": len(payload["records"]), "totals": payload["totals"]}, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
