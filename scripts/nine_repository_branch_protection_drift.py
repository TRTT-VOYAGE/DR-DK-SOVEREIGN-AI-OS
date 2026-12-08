"""Read-only nine-repository main-branch protection drift monitor.

The monitor only issues GET requests to a fixed repository allowlist. It never
changes branch protection, rulesets, repository settings, secrets, or content.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Callable

OWNER = "TRTT-VOYAGE"
REPOSITORIES = (
    "TRTT-Voyage-Publishing-Website",
    "DR-DK-SOVEREIGN-AI-OS",
    "TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-",
    "TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-",
    "DR-DK-SAAS-NEW",
    "ABU-TAHER",
    "DK-IDEAS-GODOWN",
    "TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT",
    "TRTT-VOYAGE-ALL-BACK-UP",
)
API_ROOT = "https://api.github.com"
API_VERSION = "2022-11-28"
TIMEOUT_SECONDS = 12
MAX_RESPONSE_BYTES = 131072
BASELINE_PATH = Path("config/branch-protection/nine-repository-baseline.json")
SHA_RE = re.compile(r"^[0-9a-f]{40}$")


class MonitorError(ValueError):
    """Raised when an input or GitHub response violates the monitor contract."""


class ApiReadError(MonitorError):
    def __init__(self, status: int, path: str):
        self.status = status
        self.path = path
        super().__init__(f"GitHub API returned HTTP {status} for allowlisted GET {path}")


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise MonitorError("HTTP redirects are forbidden")


def allowed_paths() -> set[str]:
    paths: set[str] = set()
    for name in REPOSITORIES:
        root = f"/repos/{OWNER}/{name}"
        paths.update((root, f"{root}/branches/main", f"{root}/rulesets"))
    return paths


def _request_json(
    path: str,
    *,
    token: str | None = None,
    opener: Callable[..., Any] | None = None,
) -> Any:
    if path not in allowed_paths() and not any(
        re.fullmatch(re.escape(f"/repos/{OWNER}/{name}/rulesets/") + r"\d+", path)
        for name in REPOSITORIES
    ):
        raise MonitorError("endpoint is not in the fixed nine-repository GET allowlist")
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": API_VERSION,
        "User-Agent": "DR-DK-Nine-Repository-Protection-Drift-Monitor/1.0",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    request = urllib.request.Request(API_ROOT + path, headers=headers, method="GET")
    open_request = opener or urllib.request.build_opener(_NoRedirect()).open
    try:
        with open_request(request, timeout=TIMEOUT_SECONDS) as response:
            if response.geturl().split("/")[2] != "api.github.com":
                raise MonitorError("response host is not api.github.com")
            raw = response.read(MAX_RESPONSE_BYTES + 1)
    except urllib.error.HTTPError as exc:
        raise ApiReadError(exc.code, path) from exc
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        raise MonitorError(f"GitHub read failed for allowlisted path {path}: {type(exc).__name__}") from exc
    if len(raw) > MAX_RESPONSE_BYTES:
        raise MonitorError("GitHub response exceeded the bounded response size")
    try:
        return json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise MonitorError("GitHub response was not valid UTF-8 JSON") from exc


def validate_snapshot(snapshot: dict[str, Any]) -> None:
    if not isinstance(snapshot, dict) or snapshot.get("schema_version") != 1:
        raise MonitorError("snapshot schema_version must be 1")
    if snapshot.get("owner") != OWNER or snapshot.get("target_branch") != "main":
        raise MonitorError("snapshot owner or target branch does not match the fixed contract")
    items = snapshot.get("repositories")
    if not isinstance(items, list):
        raise MonitorError("snapshot repositories must be a list")
    names = [item.get("full_name") for item in items if isinstance(item, dict)]
    expected = {f"{OWNER}/{name}" for name in REPOSITORIES}
    if len(names) != len(REPOSITORIES) or set(names) != expected:
        raise MonitorError("snapshot must contain each of the nine exact repositories once")
    for item in items:
        if item.get("repository_status") not in ("observed", "unavailable"):
            raise MonitorError("repository_status must be observed or unavailable")
        if item.get("branch_status") not in ("observed", "unavailable"):
            raise MonitorError("branch_status must be observed or unavailable")
        rulesets = item.get("rulesets")
        if not isinstance(rulesets, dict) or rulesets.get("status") not in ("observed", "unavailable"):
            raise MonitorError("rulesets.status must be observed or unavailable")
        if not isinstance(rulesets.get("items"), list):
            raise MonitorError("rulesets.items must be a list")
        if item.get("branch_status") == "observed":
            protection = item.get("branch_protection")
            if not isinstance(protection, dict) or not isinstance(protection.get("protected"), bool):
                raise MonitorError("observed branch protection must include a boolean protected value")
            if protection.get("required_status_checks_status") not in ("observed", "unavailable"):
                raise MonitorError("required_status_checks_status must be observed or unavailable")
            if protection["required_status_checks_status"] == "observed" and not isinstance(protection.get("required_status_check_contexts"), list):
                raise MonitorError("required status check contexts must be a list")
        sha = item.get("main_commit_sha")
        if sha is not None and (not isinstance(sha, str) or not SHA_RE.fullmatch(sha)):
            raise MonitorError("main_commit_sha must be a 40-character hexadecimal SHA")


def load_baseline(path: str | Path = BASELINE_PATH) -> dict[str, Any]:
    try:
        snapshot = json.loads(Path(path).read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise MonitorError(f"cannot load baseline: {type(exc).__name__}") from exc
    validate_snapshot(snapshot)
    return snapshot


def _ruleset_detail(item: dict[str, Any], *, token: str | None, opener=None) -> dict[str, Any]:
    ruleset_id = item.get("id")
    if not isinstance(ruleset_id, int):
        raise MonitorError("ruleset response omitted a numeric id")
    path = f"/repos/{OWNER}/{item['source_name']}/rulesets/{ruleset_id}"
    detail = _request_json(path, token=token, opener=opener)
    conditions = detail.get("conditions", {}).get("ref_name", {})
    includes = conditions.get("include", [])
    excludes = conditions.get("exclude", [])
    applies_to_main = "refs/heads/main" in includes and "refs/heads/main" not in excludes
    rules = detail.get("rules", [])
    status_rule = next((rule for rule in rules if rule.get("type") == "required_status_checks"), None)
    parameters = status_rule.get("parameters", {}) if status_rule else {}
    required = parameters.get("required_status_checks", [])
    return {
        "id": detail.get("id"),
        "name": detail.get("name"),
        "target": detail.get("target"),
        "enforcement": detail.get("enforcement"),
        "applies_to_main": applies_to_main,
        "rule_types": sorted(rule.get("type", "") for rule in rules),
        "required_status_checks": sorted(
            check.get("context", "") for check in required if isinstance(check, dict)
        ),
        "strict_required_status_checks_policy": parameters.get("strict_required_status_checks_policy"),
    }


def collect_live_snapshot(
    *,
    token: str | None = None,
    opener: Callable[..., Any] | None = None,
    captured_at: str = "runtime",
) -> dict[str, Any]:
    """Collect metadata for the exact nine repositories using GET only."""
    repositories: list[dict[str, Any]] = []
    for name in REPOSITORIES:
        full_name = f"{OWNER}/{name}"
        root = f"/repos/{full_name}"
        item: dict[str, Any] = {
            "full_name": full_name,
            "repository_status": "unavailable",
            "visibility": None,
            "default_branch": None,
            "archived": None,
            "main_commit_sha": None,
            "branch_status": "unavailable",
            "branch_protection": {
                "protected": None,
                "required_status_checks_enforcement": None,
                "required_status_check_contexts": [],
            },
            "rulesets": {"status": "unavailable", "reason": None, "items": []},
        }
        try:
            repository = _request_json(root, token=token, opener=opener)
            if repository.get("full_name", "").casefold() != full_name.casefold():
                raise MonitorError(f"repository identity mismatch for {full_name}")
            item.update({
                "repository_status": "observed",
                "visibility": repository.get("visibility"),
                "default_branch": repository.get("default_branch"),
                "archived": repository.get("archived"),
            })
        except (ApiReadError, MonitorError) as exc:
            item["repository_error"] = str(exc)
            repositories.append(item)
            continue

        try:
            branch = _request_json(f"{root}/branches/main", token=token, opener=opener)
            if branch.get("name") != "main":
                raise MonitorError(f"unexpected branch identity for {full_name}")
            commit = branch.get("commit", {})
            item["main_commit_sha"] = commit.get("sha")
            protection = branch.get("protection") or {}
            checks = protection.get("required_status_checks") or {}
            item["branch_status"] = "observed"
            checks_observed = (
                isinstance(checks, dict)
                and isinstance(checks.get("enforcement_level"), str)
                and isinstance(checks.get("contexts"), list)
            )
            item["branch_protection"] = {
                "protected": branch.get("protected") if isinstance(branch.get("protected"), bool) else None,
                "required_status_checks_status": "observed" if checks_observed else "unavailable",
                "required_status_checks_enforcement": checks.get("enforcement_level") if checks_observed else None,
                "required_status_check_contexts": sorted(checks.get("contexts", [])) if checks_observed else [],
            }
            if item["branch_protection"]["protected"] is None:
                item["branch_status"] = "unavailable"
                item["branch_error"] = "GitHub branch response omitted protected boolean"
        except (ApiReadError, MonitorError) as exc:
            item["branch_error"] = str(exc)

        try:
            summaries = _request_json(f"{root}/rulesets", token=token, opener=opener)
            if not isinstance(summaries, list):
                raise MonitorError(f"rulesets response was not a list for {full_name}")
            normalized = []
            for summary in summaries:
                source = dict(summary)
                source["source_name"] = name
                normalized.append(_ruleset_detail(source, token=token, opener=opener))
            item["rulesets"] = {"status": "observed", "reason": None, "items": sorted(normalized, key=lambda x: x["id"] or 0)}
        except ApiReadError as exc:
            item["rulesets"] = {
                "status": "unavailable",
                "reason": f"HTTP {exc.status} from rulesets read endpoint",
                "items": [],
            }
        except MonitorError as exc:
            item["rulesets"] = {"status": "unavailable", "reason": str(exc), "items": []}
        repositories.append(item)

    snapshot = {
        "schema_version": 1,
        "owner": OWNER,
        "target_branch": "main",
        "captured_at": captured_at,
        "mode": "READ_ONLY_LIVE_OBSERVATION",
        "authentication": "token_configured" if token else "unauthenticated",
        "api_methods": ["GET"],
        "repositories": repositories,
    }
    validate_snapshot(snapshot)
    return snapshot


def _ruleset_signature(item: dict[str, Any]) -> list[dict[str, Any]]:
    return sorted(item.get("items", []), key=lambda x: x.get("id") or 0)


def compare_snapshots(baseline: dict[str, Any], current: dict[str, Any]) -> dict[str, Any]:
    validate_snapshot(baseline)
    validate_snapshot(current)
    old = {item["full_name"]: item for item in baseline["repositories"]}
    new = {item["full_name"]: item for item in current["repositories"]}
    results = []
    for full_name in (f"{OWNER}/{name}" for name in REPOSITORIES):
        before, after = old[full_name], new[full_name]
        drift: list[str] = []
        unknown: list[str] = []
        for field in ("repository_status", "branch_status"):
            if after.get(field) != "observed":
                unknown.append(f"{field} unavailable")
        if before.get("repository_status") != "observed" or after.get("repository_status") != "observed":
            unknown.append("repository metadata cannot be compared")
        else:
            for field in ("visibility", "default_branch", "archived"):
                if before.get(field) != after.get(field):
                    drift.append(f"{field}: {before.get(field)!r} -> {after.get(field)!r}")
        if before.get("branch_status") != "observed" or after.get("branch_status") != "observed":
            unknown.append("main branch protection cannot be compared")
        else:
            if before["branch_protection"].get("protected") != after["branch_protection"].get("protected"):
                drift.append(
                    f"protected: {before['branch_protection'].get('protected')!r} -> "
                    f"{after['branch_protection'].get('protected')!r}"
                )
            old_checks_status = before["branch_protection"].get("required_status_checks_status")
            new_checks_status = after["branch_protection"].get("required_status_checks_status")
            if old_checks_status != "observed" or new_checks_status != "observed":
                unknown.append("required status checks cannot be compared")
            else:
                for field in ("required_status_checks_enforcement", "required_status_check_contexts"):
                    old_value = before["branch_protection"].get(field)
                    new_value = after["branch_protection"].get(field)
                    if old_value != new_value:
                        drift.append(f"{field}: {old_value!r} -> {new_value!r}")
        old_rules, new_rules = before["rulesets"], after["rulesets"]
        if old_rules.get("status") != "observed" or new_rules.get("status") != "observed":
            unknown.append("repository rulesets are not fully observable")
        elif _ruleset_signature(old_rules) != _ruleset_signature(new_rules):
            drift.append("ruleset inventory or enforcement changed")
        state = "DRIFT" if drift else ("UNKNOWN" if unknown else "MATCH")
        results.append({
            "full_name": full_name,
            "state": state,
            "drift": drift,
            "unknown": sorted(set(unknown)),
        })
    counts = {state: sum(item["state"] == state for item in results) for state in ("MATCH", "DRIFT", "UNKNOWN")}
    overall = "DRIFT_DETECTED" if counts["DRIFT"] else ("PARTIAL_UNKNOWN" if counts["UNKNOWN"] else "NO_DRIFT")
    return {"overall": overall, "counts": counts, "repositories": results}


def render_markdown(snapshot: dict[str, Any], comparison: dict[str, Any]) -> str:
    lines = [
        "# Nine-Repository Main-Branch Protection Drift Report",
        "",
        f"- Captured: {snapshot.get('captured_at', 'unknown')}",
        f"- Overall: **{comparison['overall']}**",
        f"- Counts: MATCH {comparison['counts']['MATCH']}, DRIFT {comparison['counts']['DRIFT']}, UNKNOWN {comparison['counts']['UNKNOWN']}",
        "- Mode: read-only; API methods: GET only; no settings changed.",
        "",
        "| Repository | State | Main protected | Required checks | Rulesets |",
        "|---|---|---:|---|---|",
    ]
    by_name = {item["full_name"]: item for item in snapshot["repositories"]}
    results = {item["full_name"]: item for item in comparison["repositories"]}
    for name in (f"{OWNER}/{repo}" for repo in REPOSITORIES):
        observed = by_name[name]
        result = results[name]
        protection = observed.get("branch_protection", {})
        protected = protection.get("protected")
        protected_text = str(protected).lower() if protected is not None else "unknown"
        contexts = protection.get("required_status_check_contexts", [])
        checks_text = ", ".join(contexts) if contexts else (protection.get("required_status_checks_enforcement") or "none/unknown")
        rules = observed.get("rulesets", {})
        rules_text = str(len(rules.get("items", []))) if rules.get("status") == "observed" else "unavailable"
        lines.append(f"| {name} | {result['state']} | {protected_text} | {checks_text} | {rules_text} |")
        for finding in result["drift"]:
            lines.append(f"  - DRIFT: {finding}")
        for finding in result["unknown"]:
            lines.append(f"  - UNKNOWN: {finding}")
    lines.extend(["", "## Safety", "", "This report is observational only. It does not call any GitHub write API, alter rulesets, change branch protection, read repository contents, or access secrets."])
    return "\n".join(lines) + "\n"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline", default=str(BASELINE_PATH))
    parser.add_argument("--validate-baseline", action="store_true")
    parser.add_argument("--live", action="store_true", help="perform bounded live GET-only metadata reads")
    parser.add_argument("--format", choices=("json", "markdown"), default="markdown")
    args = parser.parse_args(argv)
    try:
        baseline = load_baseline(args.baseline)
        if args.validate_baseline:
            print("PASS: nine-repository observation baseline is valid")
            return 0
        if not args.live:
            parser.error("select --validate-baseline or --live")
        token = os.environ.get("NINE_REPO_READ_TOKEN") or os.environ.get("GITHUB_TOKEN")
        current = collect_live_snapshot(token=token)
        comparison = compare_snapshots(baseline, current)
        if args.format == "json":
            print(json.dumps({"snapshot": current, "comparison": comparison}, indent=2, sort_keys=True))
        else:
            print(render_markdown(current, comparison))
        return 0
    except MonitorError as exc:
        print(f"BLOCKED: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
