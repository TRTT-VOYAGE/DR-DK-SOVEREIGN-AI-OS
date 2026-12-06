#!/usr/bin/env python3
"""Fail-closed, pinned, per-file Godown -> OS-AI transfer worker."""
from __future__ import annotations
import argparse, base64, json, os, re, sys, urllib.error, urllib.parse, urllib.request
from pathlib import Path, PurePosixPath
from typing import Any

MAX_FILES = 50
MAX_FILE_BYTES = 1_000_000
MAX_TOTAL_BYTES = 5_000_000
SHA_RE = re.compile(r"^[0-9a-f]{40}$")
REQUIRED_REVIEWS = ("license", "provenance", "dependencies", "security_privacy", "duplicate_destination")
BLOCKED_PARTS = {".git", ".github", "__pycache__", "node_modules"}
BLOCKED_NAMES = {".env", ".env.local", ".npmrc", ".pypirc", "id_rsa", "id_ed25519"}

class PromotionError(ValueError):
    pass

def safe_relative_path(value: str) -> str:
    if not isinstance(value, str) or not value or "\\" in value:
        raise PromotionError("path must be a non-empty POSIX relative path")
    path = PurePosixPath(value)
    if path.is_absolute() or any(part in ("", ".", "..") for part in path.parts):
        raise PromotionError(f"unsafe path: {value!r}")
    if any(part in BLOCKED_PARTS for part in path.parts) or path.name in BLOCKED_NAMES:
        raise PromotionError(f"blocked path: {value!r}")
    return path.as_posix()

def expected_destination_root(candidate: dict[str, Any]) -> str:
    repo_slug = candidate["repository"].split("/",1)[1]
    legacy_root = f"promoted/godown/{repo_slug}/"
    root = candidate.get("destination_root",legacy_root)
    if not isinstance(root,str) or not root.endswith("/"):
        raise PromotionError("destination_root must be a trailing-slash relative directory")
    safe_relative_path(root[:-1])
    if root != legacy_root and not re.fullmatch(r"\\.agents/skills/[a-z0-9]+(?:-[a-z0-9]+)*/",root):
        raise PromotionError("destination_root must be the repository promotion folder or one exact .agents/skills/<slug>/ folder")
    return root

def validate_candidate(manifest: dict[str, Any], resource_id: str) -> dict[str, Any]:
    if manifest.get("schema_version") != "1.0.0":
        raise PromotionError("unsupported manifest schema")
    policy = manifest.get("policy", {})
    for key in ("owner_approval_required","per_resource_approval_required","source_commit_pin_required",
                "source_blob_sha_pin_required","explicit_file_allowlist_required","preserve_license_and_notice",
                "text_files_only","overwrite_existing_files"):
        expected = False if key == "overwrite_existing_files" else True
        if policy.get(key) is not expected:
            raise PromotionError(f"policy.{key} must be {expected}")
    matches = [c for c in manifest.get("candidates",[]) if str(c.get("repository_id")) == str(resource_id)]
    if len(matches) != 1:
        raise PromotionError("resource ID must match exactly one manifest candidate")
    candidate = matches[0]
    if candidate.get("decision") != "APPROVED" or candidate.get("transfer_status") != "NOT_TRANSFERRED":
        raise PromotionError("candidate must be APPROVED and NOT_TRANSFERRED")
    approval = candidate.get("owner_approval",{})
    if approval.get("approved") is not True or approval.get("approved_by") != "ABU TAHER":
        raise PromotionError("explicit Owner approval by ABU TAHER is required")
    if not isinstance(approval.get("approval_reference"),str) or not approval["approval_reference"].startswith("https://github.com/"):
        raise PromotionError("approval_reference must link to the Owner approval PR")
    if not isinstance(approval.get("approved_at"),str) or not approval["approved_at"]:
        raise PromotionError("approved_at is required")
    if not SHA_RE.fullmatch(str(candidate.get("source_commit_sha",""))):
        raise PromotionError("exact 40-character source_commit_sha is required")
    if not candidate.get("repository") or not candidate["repository"].startswith("TRTT-VOYAGE/"):
        raise PromotionError("source repository must be a registered TRTT-VOYAGE owner/name")
    if not str(candidate.get("repository_id", "")).isdigit():
        raise PromotionError("repository_id must be the exact numeric GitHub repository ID")
    if not isinstance(candidate.get("source_branch"), str) or not candidate["source_branch"]:
        raise PromotionError("source_branch must be pinned")
    source_registry = manifest.get("source_registry", {})
    if source_registry.get("repository") != "TRTT-VOYAGE/DK-IDEAS-GODOWN":
        raise PromotionError("source registry identity mismatch")
    if not SHA_RE.fullmatch(str(source_registry.get("main_commit", ""))) or not SHA_RE.fullmatch(str(source_registry.get("registry_blob_sha", ""))):
        raise PromotionError("Godown source registry commit and blob must be pinned")
    for gate in REQUIRED_REVIEWS:
        if candidate.get("reviews",{}).get(gate) != "PASS":
            raise PromotionError(f"reviews.{gate} must be PASS")
    files = candidate.get("files")
    if not isinstance(files,list) or not files or len(files) > MAX_FILES:
        raise PromotionError("an explicit non-empty file allowlist (max 50) is required")
    prefix = expected_destination_root(candidate)
    destinations = set()
    for entry in files:
        source = safe_relative_path(entry.get("source_path"))
        destination = safe_relative_path(entry.get("destination_path"))
        if not destination.startswith(prefix):
            raise PromotionError(f"destination must stay under {prefix}")
        if destination in destinations:
            raise PromotionError("duplicate destination path")
        destinations.add(destination)
        if not SHA_RE.fullmatch(str(entry.get("source_blob_sha",""))):
            raise PromotionError(f"{source}: exact source_blob_sha is required")
    names = {PurePosixPath(e["source_path"]).name.lower() for e in files}
    if not any(n in {"license","license.md","license.txt","copying","copying.txt"} for n in names):
        raise PromotionError("allowlist must include exact source LICENSE/COPYING text")
    if candidate.get("requires_notice",False) and not any("notice" in n for n in names):
        raise PromotionError("candidate requires NOTICE but no NOTICE file is allowlisted")
    return candidate

def decode_github_file(payload: dict[str,Any], expected_sha: str) -> bytes:
    if payload.get("type") != "file" or payload.get("encoding") != "base64":
        raise PromotionError("source path must be a regular base64 file (symlinks/directories blocked)")
    if payload.get("sha") != expected_sha:
        raise PromotionError("source blob SHA does not match approved pin")
    try:
        raw = base64.b64decode(payload.get("content",""),validate=False)
    except Exception as exc:
        raise PromotionError(f"invalid base64 source content: {exc}") from exc
    if not raw or len(raw) > MAX_FILE_BYTES:
        raise PromotionError("source file is empty or exceeds 1 MB")
    try:
        raw.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise PromotionError("binary/non-UTF-8 source files are blocked") from exc
    return raw

class NoRedirectHandler(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, request, response, code, message, headers, new_url):
        return None

def github_get_json(url: str, token: str) -> dict[str,Any]:
    request = urllib.request.Request(url,headers={
        "Accept":"application/vnd.github+json","Authorization":f"Bearer {token}",
        "X-GitHub-Api-Version":"2022-11-28","User-Agent":"DR-DK-Godown-Promotion-Worker"
    },method="GET")
    opener = urllib.request.build_opener(NoRedirectHandler())
    try:
        with opener.open(request,timeout=20) as response:
            if response.status != 200:
                raise PromotionError(f"GitHub API read returned HTTP {response.status}")
            data = response.read(MAX_FILE_BYTES*2)
    except urllib.error.HTTPError as exc:
        raise PromotionError(f"GitHub API read failed with HTTP {exc.code}; redirects are not followed") from exc
    except urllib.error.URLError as exc:
        raise PromotionError(f"GitHub API read failed: {exc.reason}") from exc
    try:
        return json.loads(data.decode("utf-8"))
    except (UnicodeDecodeError,json.JSONDecodeError) as exc:
        raise PromotionError("GitHub API response was not valid JSON") from exc

def verify_source_identity(candidate: dict[str,Any], metadata: dict[str,Any]) -> None:
    if str(metadata.get("id")) != str(candidate.get("repository_id")):
        raise PromotionError("live GitHub repository ID does not match the manifest")
    if metadata.get("full_name") != candidate.get("repository"):
        raise PromotionError("live GitHub canonical repository name does not match the manifest")
    if metadata.get("default_branch") != candidate.get("source_branch"):
        raise PromotionError("live GitHub default branch does not match the manifest")
    if metadata.get("archived") is True:
        raise PromotionError("archived source repositories are blocked")
    expected_fork = candidate.get("source_class") == "fork"
    if metadata.get("fork") is not expected_fork:
        raise PromotionError("live fork status does not match the registered source class")

def fetch_repository_metadata(candidate: dict[str,Any], token: str) -> dict[str,Any]:
    metadata = github_get_json(f"https://api.github.com/repos/{candidate['repository']}",token)
    verify_source_identity(candidate,metadata)
    return metadata

def fetch_source_file(repository: str, commit_sha: str, path: str, token: str) -> dict[str,Any]:
    encoded = urllib.parse.quote(path,safe="/")
    query = urllib.parse.urlencode({"ref":commit_sha})
    url = f"https://api.github.com/repos/{repository}/contents/{encoded}?{query}"
    return github_get_json(url,token)

def promote(manifest:dict[str,Any],resource_id:str,token:str,output_root:Path)->list[str]:
    candidate=validate_candidate(manifest,resource_id)
    fetch_repository_metadata(candidate,token)
    total=0
    written=[]
    for entry in candidate["files"]:
        source=safe_relative_path(entry["source_path"])
        destination=safe_relative_path(entry["destination_path"])
        payload=fetch_source_file(candidate["repository"],candidate["source_commit_sha"],source,token)
        raw=decode_github_file(payload,entry["source_blob_sha"])
        total+=len(raw)
        if total>MAX_TOTAL_BYTES:
            raise PromotionError("resource exceeds 5 MB aggregate transfer limit")
        target=output_root/destination
        if target.exists():
            raise PromotionError(f"refusing to overwrite existing destination: {destination}")
        target.parent.mkdir(parents=True,exist_ok=True)
        target.write_bytes(raw)
        written.append(destination)
    return written

def main()->int:
    parser=argparse.ArgumentParser()
    parser.add_argument("--manifest",default="registry/godown-transfer-approvals.json")
    parser.add_argument("--resource-id",required=True)
    parser.add_argument("--output-root",default=".")
    parser.add_argument("--token-env",default="GODOWN_READ_TOKEN")
    args=parser.parse_args()
    token=os.environ.get(args.token_env,"")
    if not token:
        print(f"BLOCKED: required environment variable {args.token_env} is not configured")
        return 2
    try:
        data=json.loads(Path(args.manifest).read_text(encoding="utf-8"))
        paths=promote(data,args.resource_id,token,Path(args.output_root))
    except (OSError,json.JSONDecodeError,PromotionError) as exc:
        print(f"BLOCKED: {exc}")
        return 2
    print(f"PASS: transferred {len(paths)} pinned text files for resource {args.resource_id}")
    for path in paths: print(f"TRANSFERRED: {path}")
    return 0

if __name__=="__main__":
    raise SystemExit(main())
