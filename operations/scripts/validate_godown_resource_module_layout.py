#!/usr/bin/env python3
"""Validate the metadata-only 30-repository Godown module layout."""
from __future__ import annotations
import json
import re
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
CATALOG_PATH = ROOT / "governance" / "registry" / "godown-resource-module-catalog.json"
PLAN_PATH = ROOT / "governance" / "registry" / "godown-30-resource-promotion-plan.json"
MODULE_ROOT = "integrations/godown-resource-modules/"
ALLOWED_CATEGORIES = {"governance-and-first-party","content-and-publishing","research-and-retrieval","agent-and-automation","developer-tooling","design-and-approval","security-and-infrastructure","ai-inference-and-models","media-processing","memory-and-privacy"}

def validate_catalog(data: dict[str, Any], plan: dict[str, Any], root: Path = ROOT) -> list[str]:
    errors: list[str] = []
    rows, plan_rows = data.get("candidates"), plan.get("candidates")
    if not isinstance(rows, list): return ["candidates must be an array"]
    if not isinstance(plan_rows, list) or len(plan_rows) != 30: return ["source blueprint must contain exactly 30 candidates"]
    if data.get("status") != "MODULE_LAYOUT_ONLY_NOT_APPROVED": errors.append("catalog status must remain MODULE_LAYOUT_ONLY_NOT_APPROVED")
    if len(rows) != 30 or data.get("summary", {}).get("repository_count") != 30: errors.append("catalog must contain exactly 30 repositories")
    if "No upstream or source repository code/assets copied" not in data.get("module_content_policy", ""): errors.append("module content policy must prohibit source copying")
    by_id = {str(x.get("repository_id")): x for x in plan_rows}
    ids: set[str] = set(); names: set[str] = set(); paths: set[str] = set()
    for i, item in enumerate(rows):
        prefix=f"candidate[{i}]"
        if not isinstance(item,dict): errors.append(f"{prefix} must be an object"); continue
        rid=str(item.get("repository_id","")); repo=item.get("repository"); source=by_id.get(rid)
        if rid in ids: errors.append(f"{prefix} duplicate repository_id {rid}")
        if repo in names: errors.append(f"{prefix} duplicate repository {repo}")
        ids.add(rid); names.add(repo)
        if source is None: errors.append(f"{prefix} repository ID is absent from source blueprint")
        else:
            if f"TRTT-VOYAGE/{source.get('repository')}" != repo: errors.append(f"{prefix} repository identity differs from blueprint")
            if item.get("source_repository_url") != source.get("url"): errors.append(f"{prefix} source URL differs from blueprint")
            if item.get("upstream_url") != source.get("upstream_url"): errors.append(f"{prefix} upstream URL differs from blueprint")
        cat, slug, path=item.get("category"),item.get("module_slug"),item.get("module_path")
        if cat not in ALLOWED_CATEGORIES: errors.append(f"{prefix} has an unknown category")
        if path != f"{MODULE_ROOT}{cat}/{slug}/README.md": errors.append(f"{prefix} module_path does not match category/slug")
        if path in paths: errors.append(f"{prefix} duplicate module_path")
        paths.add(path)
        if isinstance(path,str) and not (root/path).is_file(): errors.append(f"{prefix} module README missing: {path}")
        if item.get("decision") != "HOLD": errors.append(f"{prefix} must remain HOLD")
        if item.get("transfer_status") != "NOT_TRANSFERRED": errors.append(f"{prefix} must remain NOT_TRANSFERRED")
        if item.get("owner_approval") is not False: errors.append(f"{prefix} owner approval must remain false")
        sha=item.get("source_commit_sha")
        if sha is not None and (not isinstance(sha,str) or re.fullmatch(r"[0-9a-f]{40}",sha) is None): errors.append(f"{prefix} source_commit_sha must be null or a full lowercase Git SHA")
    if ids != set(by_id): errors.append("catalog IDs must exactly match all 30 source blueprint IDs")
    summary=data.get("summary",{})
    if summary.get("category_count") != len({x.get("category") for x in rows}): errors.append("summary.category_count does not match actual categories")
    if summary.get("module_readme_count") != 30: errors.append("summary.module_readme_count must be 30")
    if summary.get("owner_approved") != 0 or summary.get("transferred") != 0: errors.append("catalog must report zero approvals and zero transfers")
    policy=data.get("policy",{})
    if policy.get("code_copying_enabled") is not False or policy.get("automatic_transfer_enabled") is not False: errors.append("copying and automatic transfer must remain disabled")
    if policy.get("owner_approval_required") is not True or policy.get("per_resource_approval_required") is not True: errors.append("per-resource Owner approval must remain required")
    return errors

def validate() -> list[str]:
    try:
        data=json.loads(CATALOG_PATH.read_text(encoding="utf-8")); plan=json.loads(PLAN_PATH.read_text(encoding="utf-8"))
    except (OSError,json.JSONDecodeError) as exc: return [f"unable to load catalog or source blueprint: {exc}"]
    return validate_catalog(data,plan)

if __name__=="__main__":
    problems=validate()
    if problems:
        for problem in problems: print(f"FAIL: {problem}")
        raise SystemExit(1)
    print("PASS: 30 unique source repositories, 10 categories, 30 module READMEs, zero approvals/transfers.")
