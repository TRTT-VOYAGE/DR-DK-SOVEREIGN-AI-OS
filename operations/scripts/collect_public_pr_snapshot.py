#!/usr/bin/env python3
"""Collect a public-only, read-only GitHub PR snapshot for the offline auditor.

Uses unauthenticated GitHub REST API requests. Repository names must be supplied
explicitly; every target is checked for public visibility before PR metadata is read.
No credentials, private repositories, write endpoints, or state-changing actions.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

API_ROOT = "https://api.github.com"
REPO_RE = re.compile(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")
USER_AGENT = "TRTT-VOYAGE-public-pr-snapshot-collector"


class CollectorError(RuntimeError):
    """Raised when a public snapshot cannot be collected safely."""


def _request_json(path: str, *, timeout: int = 20) -> Any:
    """GET a GitHub API path without credentials; reject non-API destinations."""
    if not path.startswith("/") or path.startswith("//"):
        raise CollectorError("API path must be a relative GitHub API path")
    request = Request(
        API_ROOT + path,
        headers={
            "Accept": "application/vnd.github+json",
            "User-Agent": USER_AGENT,
            "X-GitHub-Api-Version": "2022-11-28",
        },
        method="GET",
    )
    try:
        with urlopen(request, timeout=timeout) as response:
            return json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        if exc.code == 403:
            raise CollectorError("GitHub API rate limit or access restriction; snapshot stopped") from exc
        if exc.code == 404:
            raise CollectorError("Repository or public PR endpoint not found") from exc
        raise CollectorError(f"GitHub API returned HTTP {exc.code}") from exc
    except (URLError, TimeoutError, json.JSONDecodeError) as exc:
        raise CollectorError(f"GitHub API request failed: {exc}") from exc


def _validated_repo_name(full_name: str) -> str:
    if not isinstance(full_name, str) or not REPO_RE.fullmatch(full_name):
        raise CollectorError(f"Invalid owner/repository name: {full_name!r}")
    return full_name


def _confirm_public_repository(full_name: str) -> None:
    encoded = quote(full_name, safe="/")
    metadata = _request_json(f"/repos/{encoded}")
    actual_name = metadata.get("full_name") if isinstance(metadata, dict) else None
    if not isinstance(actual_name, str) or actual_name.casefold() != full_name.casefold():
        raise CollectorError(f"GitHub identity mismatch for {full_name}")
    visibility = metadata.get("visibility")
    if metadata.get("private") is not False or visibility not in (None, "public"):
        raise CollectorError(f"Refusing non-public repository: {full_name}")


def _list_repository_prs(full_name: str) -> list[dict[str, Any]]:
    encoded = quote(full_name, safe="/")
    collected: list[dict[str, Any]] = []
    page = 1
    while True:
        payload = _request_json(
            f"/repos/{encoded}/pulls?state=all&per_page=100&page={page}"
        )
        if not isinstance(payload, list):
            raise CollectorError(f"Unexpected PR response for {full_name}")
        for item in payload:
            if not isinstance(item, dict):
                raise CollectorError(f"Malformed PR entry in {full_name}")
            collected.append(item)
        if len(payload) < 100:
            return collected
        page += 1


def collect_snapshot(repositories: list[str], stale_after_days: int = 30) -> dict[str, Any]:
    """Collect schema-compatible metadata for explicitly named public repositories."""
    if not repositories:
        raise CollectorError("Supply at least one explicit public repository")
    if not isinstance(stale_after_days, int) or isinstance(stale_after_days, bool) or stale_after_days < 1:
        raise CollectorError("stale_after_days must be a positive integer")

    normalized = [_validated_repo_name(name) for name in repositories]
    seen: set[str] = set()
    for name in normalized:
        key = name.casefold()
        if key in seen:
            raise CollectorError(f"Duplicate repository requested: {name}")
        seen.add(key)

    snapshot_repositories = []
    for full_name in normalized:
        _confirm_public_repository(full_name)
        prs = []
        for item in _list_repository_prs(full_name):
            number = item.get("number")
            title = item.get("title")
            updated_at = item.get("updated_at")
            url = item.get("html_url")
            state = "merged" if item.get("merged_at") else item.get("state")
            expected_url = f"https://github.com/{full_name}/pull/{number}"
            if (
                not isinstance(number, int) or isinstance(number, bool) or number < 1
                or not isinstance(title, str) or not title.strip()
                or not isinstance(updated_at, str)
                or state not in {"open", "closed", "merged"}
                or url != expected_url
            ):
                raise CollectorError(f"Malformed or mismatched PR metadata in {full_name}")
            prs.append({
                "number": number,
                "title": title,
                "state": state,
                "updated_at": updated_at,
                "url": url,
                # The list endpoint does not establish these gates. Keep them unknown.
                "mergeable": None,
                "checks_state": "unknown",
                "review_state": "unknown",
            })
        snapshot_repositories.append({
            "full_name": full_name,
            "pull_requests": sorted(prs, key=lambda pr: pr["number"]),
        })

    return {
        "schema_version": "1.0.0",
        "snapshot_at": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "stale_after_days": stale_after_days,
        "repositories": snapshot_repositories,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", action="append", required=True, help="Explicit public owner/repository; repeatable")
    parser.add_argument("--stale-after-days", type=int, default=30)
    parser.add_argument("--output", type=Path, help="Write snapshot JSON to this path")
    args = parser.parse_args(argv)
    try:
        snapshot = collect_snapshot(args.repo, args.stale_after_days)
        # Reuse the offline auditor's structural validator when run from the repo.
        try:
            from audit_pr_inventory import validate_snapshot
        except ImportError:
            from scripts.audit_pr_inventory import validate_snapshot
        errors = validate_snapshot(snapshot)
        if errors:
            raise CollectorError("Generated snapshot failed validation: " + "; ".join(errors))
        rendered = json.dumps(snapshot, indent=2, sort_keys=True) + "\n"
        if args.output:
            args.output.write_text(rendered, encoding="utf-8")
        sys.stdout.write(rendered)
        return 0
    except (CollectorError, OSError) as exc:
        sys.stderr.write(f"snapshot collection failed: {exc}\n")
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
