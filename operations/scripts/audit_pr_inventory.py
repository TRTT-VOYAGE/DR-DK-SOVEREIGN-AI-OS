#!/usr/bin/env python3
"""Audit an offline GitHub PR snapshot for stale, duplicate and blocked work.

This tool is deliberately read-only: it never calls GitHub, closes PRs, changes
branches, or decides that a PR is merge-eligible. Missing evidence stays unknown.
"""
from __future__ import annotations

import argparse
import json
import re
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

OWNER_RE = re.compile(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")
SHA256_RE = re.compile(r"^[a-f0-9]{64}$")
ALLOWED_CHECKS = {"success", "failure", "pending", "none", "unknown"}
ALLOWED_REVIEWS = {"approved", "changes_requested", "review_required", "none", "unknown"}


def _parse_timestamp(value: Any) -> datetime | None:
    if not isinstance(value, str):
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    if parsed.tzinfo is None:
        return None
    return parsed.astimezone(timezone.utc)


def _normalized_title(value: str) -> str:
    return " ".join(re.findall(r"[a-z0-9]+", value.casefold()))


def validate_snapshot(snapshot: Any) -> list[str]:
    """Return structural errors for a snapshot; do not mutate it."""
    if not isinstance(snapshot, dict):
        return ["snapshot must be an object"]
    errors: list[str] = []
    if snapshot.get("schema_version") != "1.0.0":
        errors.append("schema_version must equal 1.0.0")
    if _parse_timestamp(snapshot.get("snapshot_at")) is None:
        errors.append("snapshot_at must be an ISO-8601 timestamp with timezone")
    stale_after = snapshot.get("stale_after_days")
    if not isinstance(stale_after, int) or isinstance(stale_after, bool) or stale_after < 1:
        errors.append("stale_after_days must be a positive integer")
    repositories = snapshot.get("repositories")
    if not isinstance(repositories, list):
        errors.append("repositories must be an array")
        return errors
    seen_repositories: set[str] = set()
    for repo_index, repository in enumerate(repositories):
        prefix = f"repositories[{repo_index}]"
        if not isinstance(repository, dict):
            errors.append(f"{prefix} must be an object")
            continue
        name = repository.get("full_name")
        if not isinstance(name, str) or not OWNER_RE.fullmatch(name):
            errors.append(f"{prefix}.full_name must be owner-qualified")
        elif name.casefold() in seen_repositories:
            errors.append(f"duplicate repository full_name: {name}")
        else:
            seen_repositories.add(name.casefold())
        pull_requests = repository.get("pull_requests")
        if not isinstance(pull_requests, list):
            errors.append(f"{prefix}.pull_requests must be an array")
            continue
        seen_numbers: set[int] = set()
        for pr_index, pr in enumerate(pull_requests):
            item = f"{prefix}.pull_requests[{pr_index}]"
            if not isinstance(pr, dict):
                errors.append(f"{item} must be an object")
                continue
            number = pr.get("number")
            if not isinstance(number, int) or isinstance(number, bool) or number < 1:
                errors.append(f"{item}.number must be a positive integer")
            elif number in seen_numbers:
                errors.append(f"{item}.number duplicates PR #{number} in {name}")
            else:
                seen_numbers.add(number)
            if not isinstance(pr.get("title"), str) or not pr["title"].strip():
                errors.append(f"{item}.title must be non-empty")
            state = pr.get("state")
            if not isinstance(state, str) or state not in {"open", "closed", "merged"}:
                errors.append(f"{item}.state must be open, closed or merged")
            if _parse_timestamp(pr.get("updated_at")) is None:
                errors.append(f"{item}.updated_at must include a timezone")
            url = pr.get("url")
            if not isinstance(url, str) or not url.startswith("https://github.com/"):
                errors.append(f"{item}.url must be an HTTPS GitHub URL")
            patch_sha = pr.get("patch_sha256")
            if patch_sha is not None and (not isinstance(patch_sha, str) or not SHA256_RE.fullmatch(patch_sha)):
                errors.append(f"{item}.patch_sha256 must be a lowercase SHA-256 when present")
            mergeable = pr.get("mergeable")
            if mergeable is not None and not isinstance(mergeable, bool):
                errors.append(f"{item}.mergeable must be true, false or null")
            checks_state = pr.get("checks_state", "unknown")
            if not isinstance(checks_state, str) or checks_state not in ALLOWED_CHECKS:
                errors.append(f"{item}.checks_state is invalid")
            review_state = pr.get("review_state", "unknown")
            if not isinstance(review_state, str) or review_state not in ALLOWED_REVIEWS:
                errors.append(f"{item}.review_state is invalid")
            if isinstance(name, str) and OWNER_RE.fullmatch(name) and isinstance(number, int) and not isinstance(number, bool):
                expected_url = f"https://github.com/{name}/pull/{number}"
                if url != expected_url:
                    errors.append(f"{item}.url must identify its exact repository and PR number")
    return errors


def audit(snapshot: dict[str, Any]) -> dict[str, Any]:
    """Return deterministic findings; duplicate matches are candidates, not actions."""
    errors = validate_snapshot(snapshot)
    if errors:
        return {"decision": "REJECTED", "errors": errors, "results": []}

    snapshot_at = _parse_timestamp(snapshot["snapshot_at"])
    assert snapshot_at is not None
    stale_after = snapshot["stale_after_days"]
    results: list[dict[str, Any]] = []

    for repository in snapshot["repositories"]:
        name = repository["full_name"]
        prs = repository["pull_requests"]
        open_prs = [pr for pr in prs if pr["state"] == "open"]
        patch_groups: dict[str, list[int]] = defaultdict(list)
        title_groups: dict[str, list[int]] = defaultdict(list)
        for pr in open_prs:
            if pr.get("patch_sha256"):
                patch_groups[pr["patch_sha256"]].append(pr["number"])
            title_groups[_normalized_title(pr["title"])].append(pr["number"])

        for pr in sorted(prs, key=lambda item: item["number"]):
            flags: list[str] = []
            number = pr["number"]
            updated_at = _parse_timestamp(pr["updated_at"])
            assert updated_at is not None
            age_days = max(0, (snapshot_at - updated_at).days)
            if pr["state"] == "open":
                digest = pr.get("patch_sha256")
                if digest and len(patch_groups[digest]) > 1:
                    flags.append("EXACT_PATCH_DUPLICATE_CANDIDATE")
                normalized = _normalized_title(pr["title"])
                if normalized and len(title_groups[normalized]) > 1 and "EXACT_PATCH_DUPLICATE_CANDIDATE" not in flags:
                    flags.append("POSSIBLE_TITLE_DUPLICATE")
                if age_days >= stale_after:
                    flags.append("STALE_OPEN")
                if pr.get("mergeable") is False:
                    flags.append("MERGE_CONFLICT")
                elif pr.get("mergeable") is None:
                    flags.append("MERGEABILITY_NOT_VERIFIED")
                checks = pr.get("checks_state", "unknown")
                if checks == "failure":
                    flags.append("CHECKS_FAILED")
                elif checks == "pending":
                    flags.append("CHECKS_PENDING")
                elif checks in {"none", "unknown"}:
                    flags.append("CHECKS_NOT_VERIFIED")
                review = pr.get("review_state", "unknown")
                if review == "changes_requested":
                    flags.append("CHANGES_REQUESTED")
                elif review in {"review_required", "unknown"}:
                    flags.append("REVIEW_NOT_VERIFIED")
            results.append({
                "repository": name,
                "number": number,
                "title": pr["title"],
                "state": pr["state"],
                "url": pr["url"],
                "age_days": age_days,
                "flags": flags,
                "merge_eligibility": "NOT DETERMINED — requires live exact-head and repository gate checks",
            })

    summary = {
        "repositories": len(snapshot["repositories"]),
        "pull_requests": len(results),
        "open": sum(item["state"] == "open" for item in results),
        "stale_open": sum("STALE_OPEN" in item["flags"] for item in results),
        "duplicate_candidates": sum(
            any(flag in item["flags"] for flag in ("EXACT_PATCH_DUPLICATE_CANDIDATE", "POSSIBLE_TITLE_DUPLICATE"))
            for item in results
        ),
        "blocked_or_unverified": sum(
            any(flag in item["flags"] for flag in (
                "MERGE_CONFLICT", "MERGEABILITY_NOT_VERIFIED", "CHECKS_FAILED",
                "CHECKS_PENDING", "CHECKS_NOT_VERIFIED", "CHANGES_REQUESTED", "REVIEW_NOT_VERIFIED"
            ))
            for item in results
        ),
    }
    return {
        "decision": "AUDIT_COMPLETE",
        "snapshot_at": snapshot["snapshot_at"],
        "stale_after_days": stale_after,
        "summary": summary,
        "results": results,
        "safety": {
            "read_only": True,
            "automatic_close_or_merge": False,
            "merge_eligibility": "NOT DETERMINED",
            "duplicate_flags_are_candidates": True,
        },
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path, help="Path to an offline PR inventory JSON snapshot")
    parser.add_argument("--output", type=Path, help="Optional path for the JSON audit report")
    args = parser.parse_args()
    try:
        payload = json.loads(args.snapshot.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        report = {"decision": "REJECTED", "errors": [str(exc)], "results": []}
        print(json.dumps(report, indent=2))
        return 2
    report = audit(payload)
    rendered = json.dumps(report, indent=2, sort_keys=True)
    if args.output:
        args.output.write_text(rendered + "\n", encoding="utf-8")
    print(rendered)
    return 0 if report["decision"] == "AUDIT_COMPLETE" else 1


if __name__ == "__main__":
    raise SystemExit(main())
