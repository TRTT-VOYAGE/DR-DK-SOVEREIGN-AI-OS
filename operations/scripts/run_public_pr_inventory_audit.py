#!/usr/bin/env python3
"""Run the public-only collector and offline PR auditor as one bounded workflow.

Repository names must be supplied explicitly. Collection is unauthenticated and
GET-only; the audit remains read-only and never closes, merges, or approves PRs.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

from scripts.audit_pr_inventory import audit
from scripts.collect_public_pr_snapshot import CollectorError, collect_snapshot


def run_inventory_audit(repositories: list[str], stale_after_days: int = 30) -> dict[str, Any]:
    """Collect an explicit public-repository snapshot and audit that exact snapshot."""
    snapshot = collect_snapshot(repositories, stale_after_days)
    report = audit(snapshot)
    report["source"] = {
        "kind": "explicit_public_github_pr_snapshot",
        "read_only": True,
        "authenticated": False,
        "automatic_close_or_merge": False,
    }
    return report


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--repo",
        action="append",
        required=True,
        help="Explicit public owner/repository; repeat for each repository",
    )
    parser.add_argument("--stale-after-days", type=int, default=30)
    parser.add_argument("--output", type=Path, help="Optional path for the JSON audit report")
    args = parser.parse_args(argv)

    try:
        report = run_inventory_audit(args.repo, args.stale_after_days)
    except (CollectorError, OSError) as exc:
        sys.stderr.write(f"public PR inventory audit failed: {exc}\n")
        return 2

    rendered = json.dumps(report, indent=2, sort_keys=True) + "\n"
    if args.output:
        try:
            args.output.write_text(rendered, encoding="utf-8")
        except OSError as exc:
            sys.stderr.write(f"could not write audit report: {exc}\n")
            return 2
    sys.stdout.write(rendered)
    return 0 if report.get("decision") == "AUDIT_COMPLETE" else 1


if __name__ == "__main__":
    raise SystemExit(main())
