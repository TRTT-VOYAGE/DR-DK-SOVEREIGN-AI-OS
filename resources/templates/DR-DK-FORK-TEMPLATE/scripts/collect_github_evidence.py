#!/usr/bin/env python3
"""Import verifiable repository commit metadata into the daily editorial evidence queue."""
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen

API = "https://api.github.com"

def fetch_commits(repository: str, token: str, limit: int = 5) -> list[dict]:
    request = Request(
        f"{API}/repos/{repository}/commits?per_page={limit}",
        headers={
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "Authorization": f"Bearer {token}" if token else "",
            "User-Agent": "DR-DK-Editorial-Evidence-Collector",
        },
    )
    with urlopen(request, timeout=20) as response:
        payload = json.loads(response.read().decode("utf-8"))
    if not isinstance(payload, list):
        raise ValueError("GitHub commits endpoint did not return a list.")
    return payload

def collect(repository: str, token: str, manifest: Path) -> int:
    existing = json.loads(manifest.read_text(encoding="utf-8")) if manifest.exists() else {"items": []}
    if not isinstance(existing, dict) or not isinstance(existing.get("items"), list):
        raise ValueError("Evidence manifest must contain an items array.")
    items = existing["items"]
    known = {item.get("source_url") for item in items if isinstance(item, dict)}
    today = datetime.now(timezone.utc).date().isoformat()
    added = 0
    for commit in fetch_commits(repository, token):
        sha = commit.get("sha", "")
        details = commit.get("commit", {})
        message = details.get("message", "").splitlines()[0].strip()
        url = commit.get("html_url", "")
        author = details.get("author") or {}
        published = (author.get("date") or today)[:10]
        if not sha or not message or not url or url in known:
            continue
        items.append({
            "title": f"Repository commit: {message}",
            "source_url": url,
            "source_type": "github_api",
            "published_at": published,
            "checked_at": today,
            "claims": [f"GitHub records commit {sha[:12]} with the subject: {message}."],
            "verification_status": "github_api_metadata",
            "corroborating_urls": [],
        })
        known.add(url)
        added += 1
    existing["items"] = items[-100:]
    manifest.parent.mkdir(parents=True, exist_ok=True)
    manifest.write_text(json.dumps(existing, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return added

if __name__ == "__main__":
    repository = os.environ.get("GITHUB_REPOSITORY", "").strip()
    if not repository or "/" not in repository:
        raise SystemExit("GITHUB_REPOSITORY must be owner/name.")
    token = os.environ.get("GITHUB_TOKEN", "")
    target = Path("editorial/evidence/daily.json")
    print(f"Added {collect(repository, token, target)} new GitHub commit evidence record(s).")
