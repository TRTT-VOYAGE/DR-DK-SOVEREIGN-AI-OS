#!/usr/bin/env python3
"""Export a verified DR-DK content package as a draft-only Blogger handoff request.

This module never calls Blogger, performs network requests, reads credentials,
or publishes content. A separate, owner-approved Blogger adapter must consume
the request and verify DRAFT status with the real service.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path
from typing import Any


class HandoffError(ValueError):
    """Raised when a content package is not safe to hand off."""


def _unique_object(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    result: dict[str, Any] = {}
    for key, value in pairs:
        if key in result:
            raise HandoffError(f"duplicate JSON key: {key}")
        result[key] = value
    return result


def _read_json(path: Path) -> dict[str, Any]:
    try:
        value = json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=_unique_object)
    except (OSError, UnicodeError, json.JSONDecodeError) as exc:
        raise HandoffError(f"cannot read {path.name}: {exc}") from exc
    if not isinstance(value, dict):
        raise HandoffError(f"{path.name} must contain a JSON object")
    return value


def _sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def validate_package(package_dir: Path) -> tuple[dict[str, Any], dict[str, Any], str, bytes, bytes]:
    package_dir = package_dir.resolve()
    if not package_dir.is_dir():
        raise HandoffError(f"package directory does not exist: {package_dir}")
    article_path = package_dir / "article.md"
    evidence_path = package_dir / "evidence-manifest.json"
    manifest_path = package_dir / "package-manifest.json"
    for path in (article_path, evidence_path, manifest_path):
        if not path.is_file():
            raise HandoffError(f"required package file is missing: {path.name}")

    article_bytes = article_path.read_bytes()
    evidence_bytes = evidence_path.read_bytes()
    manifest_bytes = manifest_path.read_bytes()
    try:
        article = article_bytes.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise HandoffError("article.md must be UTF-8") from exc
    if not article.strip():
        raise HandoffError("article.md is empty")

    manifest = _read_json(manifest_path)
    evidence = _read_json(evidence_path)
    if manifest.get("schema_version") != "1.0" or evidence.get("schema_version") != "1.0":
        raise HandoffError("unsupported package/evidence schema version")
    content_id = manifest.get("content_id")
    if not isinstance(content_id, str) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", content_id):
        raise HandoffError("invalid content_id")
    if evidence.get("content_id") != content_id:
        raise HandoffError("package and evidence content_id do not match")
    if manifest.get("status") != "draft" or evidence.get("status") != "draft":
        raise HandoffError("only draft packages can be handed off")
    if manifest.get("human_review_required") is not True or evidence.get("human_review_required") is not True:
        raise HandoffError("human review must remain mandatory")
    if manifest.get("publication_performed") is not False or evidence.get("publication_performed") is not False:
        raise HandoffError("package claims publication was performed")
    if evidence.get("network_requests_performed") != 0:
        raise HandoffError("source package must declare zero network requests")

    files = manifest.get("files")
    if not isinstance(files, dict):
        raise HandoffError("package manifest files map is missing")
    for filename, payload in (("article.md", article_bytes), ("evidence-manifest.json", evidence_bytes)):
        record = files.get(filename)
        if not isinstance(record, dict):
            raise HandoffError(f"package manifest has no checksum record for {filename}")
        if record.get("sha256") != _sha256(payload):
            raise HandoffError(f"SHA-256 mismatch for {filename}")
        if record.get("bytes") != len(payload):
            raise HandoffError(f"byte-length mismatch for {filename}")

    title = manifest.get("title")
    if not isinstance(title, str) or not title.strip() or len(title.strip()) > 180:
        raise HandoffError("package title is missing or invalid")
    heading = re.search(r"(?m)^#\s+(.+?)\s*$", article)
    if not heading or heading.group(1).strip() != title.strip():
        raise HandoffError("article heading must exactly match the package title")
    slug = manifest.get("slug")
    if not isinstance(slug, str) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
        raise HandoffError("package slug is invalid")
    if not isinstance(evidence.get("sources"), list) or not isinstance(evidence.get("claims"), list):
        raise HandoffError("evidence sources and claims must be arrays")
    return manifest, evidence, article, evidence_bytes, manifest_bytes


def export_handoff(package_dir: Path, output_root: Path, blog_alias: str = "trtt_voyage_primary") -> dict[str, Any]:
    if not re.fullmatch(r"[a-z][a-z0-9_]{2,63}", blog_alias):
        raise HandoffError("blog_alias must be a non-secret lowercase identifier")
    manifest, evidence, article, evidence_bytes, manifest_bytes = validate_package(package_dir)
    target = output_root / manifest["content_id"]
    try:
        target.mkdir(parents=True, exist_ok=False)
    except FileExistsError as exc:
        raise HandoffError(f"refusing to overwrite existing handoff: {target}") from exc

    request = {
        "schema_version": "1.0",
        "operation": "create_draft",
        "destination": "blogger",
        "blog_alias": blog_alias,
        "content_id": manifest["content_id"],
        "title": manifest["title"],
        "slug": manifest["slug"],
        "content_markdown": article,
        "labels": ["TRTT Voyage", "DR-DK OS-AI", "Human Review Required"],
        "isDraft": True,
        "publication_status": "draft",
        "human_review_required": True,
        "source_evidence": evidence,
        "source_evidence_sha256": _sha256(evidence_bytes),
        "source_package_manifest_sha256": _sha256(manifest_bytes),
        "network_requests_performed": 0,
        "publication_performed": False,
        "live_blogger_status": "NOT_TESTED",
        "authorization_boundary": "This request is not permission to publish. A separate adapter must create a Blogger DRAFT and read it back as DRAFT."
    }
    request_bytes = (json.dumps(request, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    request_path = target / "blogger-draft-request.json"
    request_path.write_bytes(request_bytes)
    handoff = {
        "schema_version": "1.0",
        "content_id": manifest["content_id"],
        "destination": "blogger",
        "blog_alias": blog_alias,
        "status": "draft_handoff_ready",
        "human_review_required": True,
        "publication_performed": False,
        "files": {
            request_path.name: {"sha256": _sha256(request_bytes), "bytes": len(request_bytes)}
        }
    }
    (target / "handoff-manifest.json").write_text(
        json.dumps(handoff, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return handoff


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--package-dir", type=Path, required=True)
    parser.add_argument("--output-root", type=Path, default=Path("artifacts/blogger-handoff"))
    parser.add_argument("--blog-alias", default="trtt_voyage_primary")
    args = parser.parse_args(argv)
    try:
        result = export_handoff(args.package_dir, args.output_root, args.blog_alias)
    except HandoffError as exc:
        print(f"BLOGGER_HANDOFF_BLOCKED: {exc}", file=sys.stderr)
        return 2
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
