#!/usr/bin/env python3
"""Search and route tasks to the 30 governed Godown resource references.

This router is intentionally non-executing: it returns documentation and review
routes only. It never imports, launches, downloads, or calls a source project.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
USAGE_MAP = ROOT / "registry" / "godown-resource-usage-map.json"
MODULE_CATALOG = ROOT / "registry" / "godown-resource-module-catalog.json"
BLOCKED_RIGHTS = {
    "BLOCKED_MISSING_LICENSE",
    "BLOCKED_PROPRIETARY",
    "BLOCKED_COMMERCIAL_TERMS",
    "SPECIALIST_REVIEW_REQUIRED",
}


class ResourceRouterError(ValueError):
    """Raised when the usage map is incomplete or inconsistent."""


def _tokens(value: str) -> set[str]:
    return set(re.findall(r"[^\W_]+", value.casefold(), flags=re.UNICODE))


def validate_usage_map(usage: dict[str, Any], catalog: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    resources = usage.get("resources")
    candidates = catalog.get("candidates")
    if usage.get("schema_version") != "1.0.0":
        errors.append("usage map schema_version must be 1.0.0")
    if not isinstance(resources, list) or len(resources) != 30:
        errors.append("usage map must contain exactly 30 resources")
        return errors
    if not isinstance(candidates, list) or len(candidates) != 30:
        errors.append("module catalog must contain exactly 30 candidates")
        return errors

    resource_repos = [item.get("repo") for item in resources if isinstance(item, dict)]
    candidate_repos = [item.get("repository") for item in candidates if isinstance(item, dict)]
    if len(resource_repos) != 30 or len(set(resource_repos)) != 30:
        errors.append("usage map repositories must be 30 unique entries")
    if set(resource_repos) != set(candidate_repos):
        errors.append("usage map repository identities do not match the module catalog")

    catalog_by_repo = {
        item.get("repository"): item
        for item in candidates
        if isinstance(item, dict)
    }
    for item in resources:
        if not isinstance(item, dict):
            errors.append("each resource must be an object")
            continue
        repo = item.get("repo", "<unknown>")
        source = catalog_by_repo.get(repo, {})
        if item.get("path") != source.get("module_path"):
            errors.append(f"{repo}: usage map module path does not match the governed catalog")
        if item.get("category") != source.get("category"):
            errors.append(f"{repo}: usage map category does not match the governed catalog")
        if item.get("rights_gate") != source.get("rights_gate"):
            errors.append(f"{repo}: rights gate does not match the governed catalog")
        if not re.fullmatch(r"[0-9a-f]{40}", str(item.get("sha", ""))):
            errors.append(f"{repo}: source SHA must be pinned to 40 hexadecimal characters")
        if item.get("execution_status") != "HOLD":
            errors.append(f"{repo}: execution_status must remain HOLD")
        if item.get("owner_approval") is not False:
            errors.append(f"{repo}: owner_approval must remain false")
        if item.get("transfer_status") != "NOT_TRANSFERRED":
            errors.append(f"{repo}: transfer_status must remain NOT_TRANSFERRED")
        if item.get("routing_status") != "REFERENCE_ROUTABLE":
            errors.append(f"{repo}: routing_status must be REFERENCE_ROUTABLE")
        if not item.get("purpose_bn") or not item.get("keywords"):
            errors.append(f"{repo}: Bangla purpose and routing keywords are required")
        if not str(item.get("source_url", "")).startswith("https://github.com/"):
            errors.append(f"{repo}: canonical GitHub source URL is required")
    if usage.get("policy", {}).get("all_runtime_execution_disabled") is not True:
        errors.append("all_runtime_execution_disabled must remain true")
    if usage.get("policy", {}).get("source_code_copied") is not False:
        errors.append("source_code_copied must remain false")
    return errors


def route_resources(query: str, usage: dict[str, Any], limit: int = 5) -> list[dict[str, Any]]:
    if not isinstance(query, str) or not query.strip():
        raise ResourceRouterError("query must not be empty")
    if limit < 1 or limit > 30:
        raise ResourceRouterError("limit must be between 1 and 30")

    query_text = query.casefold()
    query_tokens = _tokens(query_text)
    matches: list[dict[str, Any]] = []
    for resource in usage.get("resources", []):
        score = 0
        searchable = [
            resource.get("name_bn", ""),
            resource.get("purpose_bn", ""),
            resource.get("category", ""),
            resource.get("repo", ""),
            *resource.get("keywords", []),
        ]
        for value in searchable:
            text = str(value).casefold()
            if text and text in query_text:
                score += 3
            else:
                score += len(query_tokens.intersection(_tokens(text)))
        if score <= 0:
            continue

        blocked = resource.get("rights_gate") in BLOCKED_RIGHTS
        matches.append({
            "sequence": resource["n"],
            "repository": resource["repo"],
            "name_bn": resource["name_bn"],
            "category": resource["category"],
            "purpose_bn": resource["purpose_bn"],
            "source_commit_sha": resource["sha"],
            "source_url": resource["source_url"],
            "module_readme": resource["path"],
            "license": resource["license"],
            "primary_language": resource["language"],
            "language_evidence": resource["language_evidence"],
            "decision": "REFERENCE_ONLY_BLOCKED" if blocked else "REFERENCE_ONLY_REVIEW_REQUIRED",
            "execution_status": "HOLD",
            "owner_approval": False,
            "execution_allowed": False,
            "score": score,
        })
    matches.sort(key=lambda item: (-item["score"], item["sequence"]))
    return matches[:limit]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--query", required=True, help="Task or capability in Bangla or English")
    parser.add_argument("--limit", type=int, default=5)
    parser.add_argument("--json", action="store_true", help="Print machine-readable JSON")
    args = parser.parse_args()
    try:
        usage = json.loads(USAGE_MAP.read_text(encoding="utf-8"))
        catalog = json.loads(MODULE_CATALOG.read_text(encoding="utf-8"))
        errors = validate_usage_map(usage, catalog)
        if errors:
            raise ResourceRouterError("; ".join(errors))
        results = route_resources(args.query, usage, args.limit)
    except (OSError, json.JSONDecodeError, ResourceRouterError) as exc:
        print(json.dumps({"decision": "REJECTED", "reason": str(exc)}, ensure_ascii=False, indent=2))
        return 2

    payload = {
        "decision": "REFERENCE_ROUTES_FOUND" if results else "NO_MATCH",
        "query": args.query,
        "execution_performed": False,
        "execution_allowed": False,
        "results": results,
        "notice_bn": "এটি কেবল resource reference ও review route দেখায়; কোনো source code বা external service execute করে না।",
    }
    if args.json:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
    else:
        print(f"সার্চ: {args.query}")
        print(f"ম্যাচ: {len(results)}")
        for item in results:
            print(f"- [{item['sequence']:02d}] {item['name_bn']} — {item['repository']}")
            print(f"  ব্যবহার: {item['purpose_bn']}")
            print(f"  অবস্থা: {item['decision']} / {item['execution_status']}")
        print(payload["notice_bn"])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
