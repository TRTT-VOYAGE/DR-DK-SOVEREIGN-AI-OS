"""Unauthenticated, allowlisted public GitHub repository metadata probe.

Only the two exact GET routes in DRDK-API-001 are callable. No credentials,
repository contents, private resources, or write operations are supported.
"""
from __future__ import annotations

import json
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Any, Callable
from urllib.parse import urlsplit

OWNER = "TRTT-VOYAGE"
REPO = "TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-"
FULL_NAME = f"{OWNER}/{REPO}"
REPOSITORY_ID = 1471727658
API_ROOT = "https://api.github.com"
API_VERSION = "2022-11-28"
TIMEOUT_SECONDS = 8
MAX_RESPONSE_BYTES = 65536
REPOSITORY_PATH = f"/repos/{FULL_NAME}"
BRANCH_PATH = f"{REPOSITORY_PATH}/branches/main"
ALLOWED_PATHS = {REPOSITORY_PATH, BRANCH_PATH}
REPOSITORY_FIELDS = ("id", "full_name", "private", "visibility", "default_branch", "archived")


class PolicyError(ValueError):
    """Raised when a request or response violates the metadata-only contract."""


@dataclass(frozen=True)
class MetadataSnapshot:
    repository: dict[str, Any]
    branch: dict[str, str]


def _validate_request(method: str, path: str, headers: dict[str, str] | None) -> None:
    if method != "GET":
        raise PolicyError("only GET is permitted")
    if path not in ALLOWED_PATHS:
        raise PolicyError("endpoint is not allowlisted")
    for name in (headers or {}):
        if name.lower() == "authorization":
            raise PolicyError("authorization credentials are forbidden in public-only mode")


def _validate_repository(payload: dict[str, Any]) -> dict[str, Any]:
    if not isinstance(payload, dict):
        raise PolicyError("repository response must be an object")
    result = {key: payload.get(key) for key in REPOSITORY_FIELDS}
    if result["id"] != REPOSITORY_ID:
        raise PolicyError("repository ID mismatch")
    if result["full_name"] != FULL_NAME:
        raise PolicyError("canonical repository name mismatch")
    if result["private"] is not False or result["visibility"] != "public":
        raise PolicyError("private repository targets are forbidden")
    if result["default_branch"] != "main":
        raise PolicyError("unexpected default branch")
    if not isinstance(result["archived"], bool):
        raise PolicyError("archived metadata must be boolean")
    return result


def _validate_branch(payload: dict[str, Any]) -> dict[str, str]:
    if not isinstance(payload, dict):
        raise PolicyError("branch response must be an object")
    if payload.get("name") != "main":
        raise PolicyError("only the main branch is permitted")
    commit = payload.get("commit")
    if not isinstance(commit, dict) or not isinstance(commit.get("sha"), str):
        raise PolicyError("branch commit SHA is missing")
    sha = commit["sha"]
    if len(sha) != 40 or any(ch not in "0123456789abcdef" for ch in sha.lower()):
        raise PolicyError("branch commit SHA is malformed")
    return {"name": "main", "commit.sha": sha}


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise PolicyError("HTTP redirects are forbidden")


def _fetch_json(
    path: str,
    *,
    method: str = "GET",
    headers: dict[str, str] | None = None,
    opener: Callable[..., Any] | None = None,
) -> dict[str, Any]:
    _validate_request(method, path, headers)
    request_headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": API_VERSION,
        "User-Agent": "DRDK-public-metadata-probe",
    }
    request = urllib.request.Request(API_ROOT + path, headers=request_headers, method="GET")
    open_request = opener or urllib.request.build_opener(_NoRedirect()).open
    try:
        with open_request(request, timeout=TIMEOUT_SECONDS) as response:
            if urlsplit(response.geturl()).netloc != "api.github.com":
                raise PolicyError("response host is not api.github.com")
            raw = response.read(MAX_RESPONSE_BYTES + 1)
    except urllib.error.HTTPError as exc:
        if exc.code in (301, 302, 303, 307, 308):
            raise PolicyError("HTTP redirects are forbidden") from exc
        # Classify rate limiting without printing the raw response or runner IP.
        try:
            error_payload = json.loads(exc.read(1024).decode("utf-8"))
            message = str(error_payload.get("message", "")).lower()
        except (UnicodeDecodeError, json.JSONDecodeError, AttributeError):
            message = ""
        if "rate limit" in message or "secondary rate" in message:
            reason = "rate limited"
        else:
            reason = "request denied"
        raise PolicyError(f"GitHub API {reason}: HTTP {exc.code} on allowlisted path {path}") from exc
    if len(raw) > MAX_RESPONSE_BYTES:
        raise PolicyError("response exceeds the bounded size limit")
    try:
        value = json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise PolicyError("response is not valid UTF-8 JSON") from exc
    if not isinstance(value, dict):
        raise PolicyError("API response must be a JSON object")
    return value


def run_probe(opener: Callable[..., Any] | None = None) -> MetadataSnapshot:
    repository = _validate_repository(_fetch_json(REPOSITORY_PATH, opener=opener))
    branch = _validate_branch(_fetch_json(BRANCH_PATH, opener=opener))
    return MetadataSnapshot(repository=repository, branch=branch)


def main() -> int:
    try:
        snapshot = run_probe()
    except (PolicyError, OSError, TimeoutError) as exc:
        print(f"FAIL: public metadata probe: {exc}")
        return 1
    print("PASS: unauthenticated public GitHub metadata probe")
    print(json.dumps({
        "repository": snapshot.repository,
        "branch": snapshot.branch,
        "authentication": "none",
        "methods": ["GET"],
        "runtime_enabled": False,
    }, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
