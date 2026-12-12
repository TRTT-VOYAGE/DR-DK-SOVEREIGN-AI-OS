#!/usr/bin/env python3
"""Read-only, evidence-first GitHub repository inventory and README link auditor.

Requires Python 3.11+ and GITHUB_TOKEN (or GH_TOKEN). Never writes to GitHub.
"""
from __future__ import annotations

import argparse
import base64
import csv
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

API = "https://api.github.com"
SECRET_KEYS = {"token", "access_token", "api_key", "apikey", "client_secret", "password", "secret"}
LINK_RE = re.compile(r"!??\[[^\]]*\]\((<[^>]+>|[^)]+)\)|<((?:https?://)[^>]+)>", re.I)
BARE_URL_RE = re.compile(r"(?<![\w/])https?://[^\s<>\])]+", re.I)


def redact_url(value: str) -> str:
    """Remove credentials and secret-looking query parameters before persistence."""
    try:
        parts = urllib.parse.urlsplit(value)
        query = urllib.parse.parse_qsl(parts.query, keep_blank_values=True)
        safe = [(k, "[REDACTED]" if k.lower() in SECRET_KEYS or any(x in k.lower() for x in ("token", "secret", "password", "key")) else v) for k, v in query]
        host = parts.hostname or ""
        if parts.port:
            host += f":{parts.port}"
        return urllib.parse.urlunsplit((parts.scheme, host, parts.path, urllib.parse.urlencode(safe), ""))
    except ValueError:
        return "[INVALID_URL]"


def extract_links(markdown: str) -> list[str]:
    found: list[str] = []
    for match in LINK_RE.finditer(markdown):
        raw = match.group(1) or match.group(2) or ""
        raw = raw.strip().strip("<>").split()[0] if raw.strip() else ""
        if raw:
            found.append(raw)
    for raw in BARE_URL_RE.findall(markdown):
        if raw not in found:
            found.append(raw.rstrip(".,;:"))
    return list(dict.fromkeys(found))


def classify_link(url: str) -> str:
    value = url.strip()
    if not value or value.startswith(("#", "mailto:", "tel:", "data:")):
        return "NON_HTTP_OR_ANCHOR"
    parsed = urllib.parse.urlsplit(value)
    if not parsed.scheme and not parsed.netloc:
        return "RELATIVE_NOT_CHECKED"
    if parsed.scheme not in ("http", "https"):
        return "UNSUPPORTED_SCHEME"
    if parsed.username or parsed.password:
        return "CREDENTIALS_REDACTED"
    return "HTTP_CHECK_PENDING"


@dataclass
class LinkResult:
    url: str
    classification: str
    status_code: int | None = None
    final_url: str | None = None
    detail: str | None = None


class GitHub:
    def __init__(self, token: str, timeout: float = 15.0):
        self.token = token
        self.timeout = timeout

    def get(self, path: str) -> tuple[Any, dict[str, str]]:
        request = urllib.request.Request(
            API + path,
            headers={
                "Accept": "application/vnd.github+json",
                "Authorization": f"Bearer {self.token}",
                "X-GitHub-Api-Version": "2022-11-28",
                "User-Agent": "DR-DK-ReadOnly-Repository-Auditor",
            },
        )
        try:
            with urllib.request.urlopen(request, timeout=self.timeout) as response:
                payload = response.read()
                return json.loads(payload) if payload else None, dict(response.headers.items())
        except urllib.error.HTTPError as exc:
            if exc.code in (401, 403, 404):
                return {"_error": exc.code, "_message": str(exc.reason)}, dict(exc.headers.items())
            raise

    def owner_repositories(self) -> list[dict[str, Any]]:
        repos: list[dict[str, Any]] = []
        page = 1
        while True:
            payload, headers = self.get(f"/user/repos?affiliation=owner&per_page=100&page={page}&sort=updated")
            if not isinstance(payload, list):
                raise RuntimeError(f"GitHub repository listing failed: {payload}")
            repos.extend(payload)
            if len(payload) < 100:
                break
            page += 1
        return repos

    def readme(self, full_name: str) -> tuple[str | None, str]:
        payload, _ = self.get(f"/repos/{full_name}/readme")
        if isinstance(payload, dict) and payload.get("_error"):
            code = payload["_error"]
            return None, "AUTH_REQUIRED" if code in (401, 403) else "NOT_FOUND"
        if not isinstance(payload, dict) or not payload.get("content"):
            return None, "NO_README"
        try:
            return base64.b64decode(payload["content"]).decode("utf-8", errors="replace"), "READ"
        except (ValueError, KeyError):
            return None, "DECODE_FAILED"


def check_http(url: str, timeout: float) -> LinkResult:
    safe = redact_url(url)
    try:
        request = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "DR-DK-Link-Auditor/1.0"})
        try:
            response = urllib.request.urlopen(request, timeout=timeout)
        except urllib.error.HTTPError as exc:
            if exc.code in (401, 403):
                return LinkResult(safe, "AUTH_REQUIRED", exc.code, redact_url(exc.geturl()), str(exc.reason))
            if exc.code == 405:
                request = urllib.request.Request(url, headers={"Range": "bytes=0-0", "User-Agent": "DR-DK-Link-Auditor/1.0"})
                response = urllib.request.urlopen(request, timeout=timeout)
            else:
                return LinkResult(safe, "HTTP_ERROR", exc.code, redact_url(exc.geturl()), str(exc.reason))
        with response:
            status = response.status
            final_url = redact_url(response.geturl())
            label = "PASS" if 200 <= status < 400 else "HTTP_ERROR"
            return LinkResult(safe, label, status, final_url)
    except urllib.error.URLError as exc:
        reason = getattr(exc, "reason", exc)
        return LinkResult(safe, "TIMEOUT_OR_NETWORK_ERROR", None, None, str(reason)[:180])
    except (TimeoutError, OSError) as exc:
        return LinkResult(safe, "TIMEOUT_OR_NETWORK_ERROR", None, None, str(exc)[:180])


def permission_flags(repo: dict[str, Any]) -> dict[str, bool | None]:
    """Return only explicit GitHub permission flags; missing data stays unknown."""
    permissions = repo.get("permissions")
    if not isinstance(permissions, dict):
        return {key: None for key in ("admin", "maintain", "push", "triage", "pull")}
    return {
        key: permissions.get(key) if isinstance(permissions.get(key), bool) else None
        for key in ("admin", "maintain", "push", "triage", "pull")
    }

def provenance_fields(repo: dict[str, Any]) -> dict[str, Any]:
    """Preserve unknown provenance metadata instead of inferring non-fork or no license."""
    fork_value = repo.get("fork")
    fork = fork_value if isinstance(fork_value, bool) else None
    license_info = repo.get("license")
    if "license" not in repo:
        license_state = "METADATA_MISSING"
        license_spdx = None
    elif isinstance(license_info, dict) and license_info.get("spdx_id"):
        license_state = "DECLARED"
        license_spdx = license_info["spdx_id"]
    else:
        license_state = "UNCLASSIFIED_OR_UNLICENSED"
        license_spdx = None
    parent = repo.get("parent")
    source = repo.get("source")
    return {
        "fork": fork,
        "parent": parent.get("full_name") if isinstance(parent, dict) else None,
        "source": source.get("full_name") if isinstance(source, dict) else None,
        "license_spdx": license_spdx,
        "license_state": license_state,
    }


def audit_repository(api: GitHub, repo: dict[str, Any], check_links: bool, timeout: float) -> dict[str, Any]:
    full_name = repo.get("full_name", "")
    readme, readme_state = api.readme(full_name)
    links: list[dict[str, Any]] = []
    if readme is not None:
        candidates = extract_links(readme)
        for candidate in candidates:
            kind = classify_link(candidate)
            if kind == "HTTP_CHECK_PENDING" and check_links:
                result = asdict(check_http(candidate, timeout))
                links.append(result)
            else:
                links.append(asdict(LinkResult(redact_url(candidate), kind)))
    provenance = provenance_fields(repo)
    return {
        "repository_id": repo.get("id"),
        "owner": (repo.get("owner") or {}).get("login"),
        "full_name": full_name,
        "html_url": repo.get("html_url"),
        "permissions": permission_flags(repo),
        "visibility": "PRIVATE" if repo.get("private") else "PUBLIC",
        "default_branch": repo.get("default_branch"),
        "archived": bool(repo.get("archived")),
        **provenance,
        "updated_at": repo.get("updated_at"),
        "readme_state": readme_state,
        "links": links,
        "relative_links_not_checked": sum(x["classification"] == "RELATIVE_NOT_CHECKED" for x in links),
        "status": "PARTIAL" if readme_state != "READ" or any(x["classification"] in ("RELATIVE_NOT_CHECKED", "HTTP_CHECK_PENDING") for x in links) else "AUDITED",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Read-only GitHub repository and README link audit")
    parser.add_argument("--out", default="repository-audit.json")
    parser.add_argument("--csv", default="repository-audit.csv")
    parser.add_argument("--check-links", action="store_true", help="Make external HTTP HEAD requests")
    parser.add_argument("--timeout", type=float, default=8.0)
    parser.add_argument("--workers", type=int, default=6)
    args = parser.parse_args()
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if not token:
        print("BLOCKED: set GITHUB_TOKEN or GH_TOKEN in the environment; never paste tokens into files.", file=sys.stderr)
        return 2
    api = GitHub(token)
    repos = api.owner_repositories()
    results: list[dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=max(1, min(args.workers, 12))) as pool:
        futures = {pool.submit(audit_repository, api, repo, args.check_links, args.timeout): repo for repo in repos}
        for future in as_completed(futures):
            repo = futures[future]
            try:
                results.append(future.result())
            except Exception as exc:  # retain failures as evidence; never silently drop a repository
                results.append({"full_name": repo.get("full_name"), "status": "FAILED", "error": str(exc)[:240]})
    results.sort(key=lambda item: item.get("full_name") or "")
    report = {
        "schema_version": 1,
        "mode": "READ_ONLY",
        "repository_count": len(results),
        "audited_count": sum(item.get("status") == "AUDITED" for item in results),
        "partial_count": sum(item.get("status") == "PARTIAL" for item in results),
        "failed_count": sum(item.get("status") == "FAILED" for item in results),
        "repositories": results,
    }
    Path(args.out).write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    with Path(args.csv).open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(
            handle,
            fieldnames=[
                "repository_id", "owner", "full_name", "status", "visibility", "fork",
                "parent", "source", "license_spdx", "license_state", "readme_state", "relative_links_not_checked",
                "permission_admin", "permission_maintain", "permission_push",
                "permission_triage", "permission_pull",
            ],
        )
        writer.writeheader()
        for item in results:
            permissions = item.get("permissions") or {}
            row = {key: item.get(key, "") for key in writer.fieldnames if not key.startswith("permission_")}
            row.update({f"permission_{key}": permissions.get(key, "") for key in ("admin", "maintain", "push", "triage", "pull")})
            writer.writerow(row)
    print(json.dumps({key: report[key] for key in ("repository_count", "audited_count", "partial_count", "failed_count")}, ensure_ascii=False))
    return 0 if report["failed_count"] == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
