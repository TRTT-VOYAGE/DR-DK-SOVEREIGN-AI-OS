#!/usr/bin/env python3
"""Open one review PR per owned fork to install the allowlisted OS-AI health worker.

The rollout never writes to a default branch and never merges a pull request.
It uses only the GitHub REST API and a repository-scoped token supplied by
GitHub Actions. No token value is printed.
"""
from __future__ import annotations

import base64
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

OWNER = "TRTT-VOYAGE"
API = "https://api.github.com"
DEFAULT_TARGET_SCOPE = "SINGLE_REPO"

RECEIVER_PATH = ".github/workflows/os-ai-worker-receiver.yml"
WORKER_PATH = ".github/os-ai/worker.py"
BRANCH = "chore/os-ai-worker-receiver-v2"
TEMPLATE_PATH = Path(__file__).resolve().parents[1] / ".github" / "templates" / "os-ai-worker-receiver.yml"
WORKER_TEMPLATE_PATH = Path(__file__).resolve().with_name("os_ai_worker.py")


class GitHubAPIError(RuntimeError):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status


class GitHubAPI:
    def __init__(self, token: str):
        if not token:
            raise ValueError("GITHUB_TOKEN is required; configure OS_AI_FLEET_TOKEN in Actions secrets.")
        self.token = token

    def request(self, method: str, path: str, payload: dict[str, Any] | None = None) -> Any:
        data = None if payload is None else json.dumps(payload).encode("utf-8")
        request = urllib.request.Request(
            API + path,
            data=data,
            method=method,
            headers={
                "Accept": "application/vnd.github+json",
                "Authorization": f"Bearer {self.token}",
                "X-GitHub-Api-Version": "2022-11-28",
                "Content-Type": "application/json",
                "User-Agent": "DR-DK-Sovereign-AI-OS-Fleet-Rollout",
            },
        )
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                raw = response.read()
                return json.loads(raw.decode("utf-8")) if raw else None
        except urllib.error.HTTPError as error:
            raw = error.read().decode("utf-8", errors="replace")
            try:
                message = json.loads(raw).get("message", raw)
            except json.JSONDecodeError:
                message = raw
            raise GitHubAPIError(error.code, str(message)) from error
        except urllib.error.URLError as error:
            raise RuntimeError(f"GitHub API network error: {error.reason}") from error


def is_owned_active_fork(repo: dict[str, Any]) -> bool:
    owner = (repo.get("owner") or {}).get("login")
    permissions = repo.get("permissions") or {}
    return (
        owner == OWNER
        and repo.get("fork") is True
        and repo.get("archived") is False
        and permissions.get("admin") is True
    )


BATCH_SIZE = 10


def select_targets(
    repos: list[dict[str, Any]],
    scope: str,
    repo_name: str = "",
    batch_index: int = 0,
) -> list[dict[str, Any]]:
    eligible = [repo for repo in repos if is_owned_active_fork(repo)]
    ordered = sorted(
        eligible,
        key=lambda repo: repo.get("full_name") or f"{OWNER}/{repo.get('name', '')}",
    )
    if scope == "ALL_OWNED_FORKS":
        return ordered
    if scope == "BATCH_10":
        if isinstance(batch_index, bool) or not isinstance(batch_index, int) or batch_index < 0:
            raise ValueError("BATCH_10 requires a non-negative integer batch index.")
        start = batch_index * BATCH_SIZE
        if start >= len(ordered):
            raise ValueError("BATCH_10 index is outside the current owned-fork inventory.")
        return ordered[start : start + BATCH_SIZE]
    if scope == "SINGLE_REPO":
        if not repo_name:
            raise ValueError("repo_name is required when target_scope is SINGLE_REPO.")
        matches = [repo for repo in ordered if repo.get("name") == repo_name]
        if len(matches) != 1:
            raise ValueError("SINGLE_REPO target must match exactly one active, admin-accessible TRTT-VOYAGE fork.")
        return matches
    raise ValueError("Unsupported target_scope.")


REGISTRY_PATH = Path(__file__).resolve().parents[2] / "governance" / "registry" / "repositories.json"


def validate_registry_enrollment(
    scope: str,
    targets: list[dict[str, Any]],
    registry: dict[str, Any],
    *,
    all_targets: list[dict[str, Any]] | None = None,
    batch_index: int = 0,
) -> None:
    """Fail closed before installing a receiver unless every target is reviewed and enrolled."""
    records = registry.get("repository_records")
    if not isinstance(records, list):
        raise ValueError("BLOCKED: repository registry has no valid repository_records list.")

    by_name: dict[str, dict[str, Any]] = {}
    for record in records:
        if not isinstance(record, dict):
            raise ValueError("BLOCKED: repository registry contains a malformed record.")
        name = record.get("repository")
        if not isinstance(name, str) or not name.startswith(OWNER + "/"):
            continue
        if name in by_name:
            raise ValueError(f"BLOCKED: duplicate registry record for {name}.")
        by_name[name] = record

    target_name_list = [
        repo.get("full_name", f"{OWNER}/{repo.get('name', '')}")
        for repo in targets
    ]
    if any(not isinstance(name, str) or not name.startswith(OWNER + "/") for name in target_name_list):
        raise ValueError("BLOCKED: every rollout target must be a canonical TRTT-VOYAGE repository name.")
    if len(target_name_list) != len(set(target_name_list)):
        raise ValueError("BLOCKED: duplicate repository targets are not allowed.")
    target_names = set(target_name_list)
    if scope == "ALL_OWNED_FORKS":
        if registry.get("inventory_complete") is not True:
            raise ValueError("BLOCKED: fleet rollout requires inventory_complete=true.")
        if registry.get("inventory_count") != len(records):
            raise ValueError("BLOCKED: fleet rollout requires inventory_count to match registry records.")
        registered_forks = {
            name for name, record in by_name.items()
            if record.get("is_fork") is True
        }
        if target_names != registered_forks:
            raise ValueError("BLOCKED: selected rollout targets do not exactly match the complete registered fork inventory.")
    elif scope == "BATCH_10":
        if registry.get("inventory_complete") is not True:
            raise ValueError("BLOCKED: BATCH_10 requires inventory_complete=true.")
        if registry.get("inventory_count") != len(records):
            raise ValueError("BLOCKED: BATCH_10 requires inventory_count to match registry records.")
        if all_targets is None:
            raise ValueError("BLOCKED: BATCH_10 requires the complete live owned-fork inventory.")
        all_names = [
            repo.get("full_name", f"{OWNER}/{repo.get('name', '')}")
            for repo in all_targets
        ]
        if any(not isinstance(name, str) or not name.startswith(OWNER + "/") for name in all_names):
            raise ValueError("BLOCKED: BATCH_10 live inventory contains a non-canonical owner.")
        if len(all_names) != len(set(all_names)):
            raise ValueError("BLOCKED: BATCH_10 live inventory contains duplicate repository names.")
        registered_forks = {
            name for name, record in by_name.items()
            if record.get("is_fork") is True
        }
        if set(all_names) != registered_forks:
            raise ValueError("BLOCKED: BATCH_10 live inventory does not exactly match the complete registered fork inventory.")
        ordered_names = sorted(all_names)
        start = batch_index * BATCH_SIZE
        expected_names = set(ordered_names[start : start + BATCH_SIZE])
        if not expected_names or target_names != expected_names or len(target_names) > BATCH_SIZE:
            raise ValueError("BLOCKED: BATCH_10 targets do not match the requested deterministic batch.")
    elif scope != "SINGLE_REPO":
        raise ValueError("BLOCKED: unsupported rollout scope.")

    required_reviews = (
        "origin_and_license_review",
        "permissions_review",
        "security_review",
        "capability_contract",
    )
    for name in sorted(target_names):
        record = by_name.get(name)
        if record is None:
            raise ValueError(f"BLOCKED: {name} has no explicit registry enrollment.")
        if record.get("is_fork") is not True:
            raise ValueError(f"BLOCKED: {name} is not recorded as an owned fork.")
        if record.get("integration_status") != "enrolled" or record.get("runtime_enabled") is not True:
            raise ValueError(f"BLOCKED: {name} is not explicitly enrolled with runtime_enabled=true.")
        if "health_audit_pr" not in (record.get("allowed_operations") or []):
            raise ValueError(f"BLOCKED: {name} does not allow the health_audit_pr operation.")
        for field in required_reviews:
            if record.get(field) != "passed":
                raise ValueError(f"BLOCKED: {name} requires {field}=passed before rollout.")


def validate_receiver_template(content: str) -> None:
    required = (
        "repository_dispatch:",
        "types: [drdk-os-command]",
        "github.event.sender.login == 'TRTT-VOYAGE'",
        "python3 .github/os-ai/worker.py",
        "gh pr create",
        "Owner review and merge are required",
    )
    if any(marker not in content for marker in required):
        raise ValueError("Receiver template is missing a required owner-gated worker marker.")
    if "gh pr merge" in content or "--auto" in content or "eval " in content or "os.system(" in content:
        raise ValueError("Receiver template contains a forbidden auto-merge or dynamic execution pattern.")


def validate_worker_template(content: str) -> None:
    required = (
        'SUPPORTED_COMMANDS = {"os-ai-health-and-rules-sync"}',
        "def validate_dispatch_event",
        "def build_artifacts",
        "HEALTH_REPORT_GENERATED",
        "production_runtime_verified",
    )
    if any(marker not in content for marker in required):
        raise ValueError("OS-AI worker template is missing an allowlisted health-audit marker.")
    if any(marker in content for marker in ("import subprocess", "from subprocess", "subprocess.", "os.system(", "eval(", "exec(")):
        raise ValueError("OS-AI worker template contains a forbidden dynamic execution primitive.")


def list_owned_repositories(api: GitHubAPI) -> list[dict[str, Any]]:
    repos: list[dict[str, Any]] = []
    for page in range(1, 21):
        batch = api.request("GET", f"/user/repos?affiliation=owner&per_page=100&page={page}&sort=full_name")
        if not isinstance(batch, list):
            raise RuntimeError("Unexpected GitHub repository-list response.")
        repos.extend(batch)
        if len(batch) < 100:
            break
    return repos


def _content_exists(api: GitHubAPI, full_name: str, path: str, base: str) -> bool:
    encoded_path = urllib.parse.quote(path, safe="/")
    encoded_base = urllib.parse.quote(base, safe="")
    try:
        api.request("GET", f"/repos/{full_name}/contents/{encoded_path}?ref={encoded_base}")
        return True
    except GitHubAPIError as error:
        if error.status == 404:
            return False
        raise


def install_receiver(api: GitHubAPI, repo: dict[str, Any], template: str, worker: str) -> str:
    name = repo.get("name", "")
    full_name = repo.get("full_name", f"{OWNER}/{name}")
    base = repo.get("default_branch")
    if not base or int(repo.get("size") or 0) == 0:
        return "BLOCKED_EMPTY_OR_NO_DEFAULT_BRANCH"

    receiver_exists = _content_exists(api, full_name, RECEIVER_PATH, base)
    worker_exists = _content_exists(api, full_name, WORKER_PATH, base)
    if receiver_exists and worker_exists:
        return "ALREADY_INSTALLED"
    if receiver_exists or worker_exists:
        return "BLOCKED_PARTIAL_INSTALL_REQUIRES_OWNER_REVIEW"

    branch_ref = urllib.parse.quote(BRANCH, safe="")
    ref_path = f"/repos/{full_name}/git/ref/heads/{branch_ref}"
    try:
        api.request("GET", ref_path)
        query = urllib.parse.urlencode({"state": "open", "head": f"{OWNER}:{BRANCH}", "base": base})
        open_prs = api.request("GET", f"/repos/{full_name}/pulls?{query}")
        if open_prs:
            return f"PR_ALREADY_OPEN:{open_prs[0].get('html_url', '')}"
        return "BLOCKED_BRANCH_EXISTS_WITHOUT_OPEN_PR"
    except GitHubAPIError as error:
        if error.status != 404:
            raise

    base_ref = urllib.parse.quote(base, safe="")
    base_data = api.request("GET", f"/repos/{full_name}/git/ref/heads/{base_ref}")
    base_sha = base_data["object"]["sha"]
    api.request("POST", f"/repos/{full_name}/git/refs", {"ref": f"refs/heads/{BRANCH}", "sha": base_sha})

    for path, content, message in (
        (RECEIVER_PATH, template, "chore(os-ai): add allowlisted health worker receiver"),
        (WORKER_PATH, worker, "chore(os-ai): add repository health audit worker"),
    ):
        encoded_path = urllib.parse.quote(path, safe="/")
        encoded = base64.b64encode(content.encode("utf-8")).decode("ascii")
        api.request(
            "PUT",
            f"/repos/{full_name}/contents/{encoded_path}",
            {"message": message, "content": encoded, "branch": BRANCH},
        )

    body = (
        "## OS-AI Allowlisted Health Worker\n"
        "Adds an owner-signed repository_dispatch receiver and a fixed Python health-audit worker. "
        "The worker writes a repository integration manifest and a health report on a feature branch.\n\n"
        "**Safety:** only os-ai-health-and-rules-sync is accepted. No arbitrary command, source-code "
        "execution, deployment, publishing, messaging, secret access, self-approval, auto-merge, or "
        "default-branch write is performed. Owner review and merge are required.\n"
    )
    try:
        pr = api.request(
            "POST",
            f"/repos/{full_name}/pulls",
            {"title": "OS-AI: add allowlisted repository health worker", "head": BRANCH, "base": base, "body": body, "draft": False},
        )
        return f"PR_CREATED:{pr.get('html_url', '')}"
    except GitHubAPIError as error:
        if error.status == 422:
            query = urllib.parse.urlencode({"state": "open", "head": f"{OWNER}:{BRANCH}", "base": base})
            open_prs = api.request("GET", f"/repos/{full_name}/pulls?{query}")
            if open_prs:
                return f"PR_ALREADY_OPEN:{open_prs[0].get('html_url', '')}"
        raise


def main() -> int:
    token = os.environ.get("GITHUB_TOKEN", "")
    scope = os.environ.get("TARGET_SCOPE", DEFAULT_TARGET_SCOPE)
    repo_name = os.environ.get("TARGET_REPO", "").strip()
    try:
        batch_index = int(os.environ.get("TARGET_BATCH_INDEX", "0"))
    except ValueError as error:
        raise ValueError("TARGET_BATCH_INDEX must be a non-negative integer.") from error
    api = GitHubAPI(token)
    template = TEMPLATE_PATH.read_text(encoding="utf-8")
    worker = WORKER_TEMPLATE_PATH.read_text(encoding="utf-8")
    validate_receiver_template(template)
    validate_worker_template(worker)

    repos = list_owned_repositories(api)
    all_targets = select_targets(repos, "ALL_OWNED_FORKS") if scope == "BATCH_10" else None
    targets = select_targets(repos, scope, repo_name, batch_index=batch_index)
    registry = json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))
    validate_registry_enrollment(
        scope,
        targets,
        registry,
        all_targets=all_targets,
        batch_index=batch_index,
    )
    if scope == "ALL_OWNED_FORKS" and not targets:
        print("BLOCKED: no active, admin-accessible owned forks were returned by GitHub.")
        return 2

    counts: dict[str, int] = {}
    failures = 0
    print(f"Inventory: {len(repos)} repositories visible to token; {len(targets)} eligible fork target(s).")
    if scope == "BATCH_10":
        print(f"Batch: {batch_index} (zero-based), maximum {BATCH_SIZE} repositories; ordering is canonical full_name.")
    for index, repo in enumerate(targets, start=1):
        full_name = repo.get("full_name", repo.get("name", "unknown"))
        try:
            status = install_receiver(api, repo, template, worker)
        except Exception as error:  # continue so one inaccessible fork does not hide the rest
            status = f"FAIL:{type(error).__name__}:{error}"
            failures += 1
        key = status.split(":", 1)[0]
        counts[key] = counts.get(key, 0) + 1
        print(f"[{index}/{len(targets)}] {full_name}: {status}")
        time.sleep(0.15)

    print("SUMMARY: " + json.dumps({"eligible": len(targets), "failures": failures, "statuses": counts}, sort_keys=True))
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
