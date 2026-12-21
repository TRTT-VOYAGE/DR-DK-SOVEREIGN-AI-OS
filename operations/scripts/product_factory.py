#!/usr/bin/env python3
"""Governed, offline-first product scaffold, verification and packaging pipeline."""
from __future__ import annotations

import argparse
import html
import json
import os
import re
import sys
import tempfile
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PRODUCT_TYPES = {"static_web", "content_site", "saas_blueprint"}
ALLOWED_BRIEF_KEYS = {"product_name", "summary", "product_type", "audience", "success_metric", "version", "brand", "constraints"}
FORBIDDEN_KEYS = {"api_key", "token", "password", "secret", "private_key"}
PIPELINE = ["INTAKE", "PLANNED", "SCAFFOLDED", "VERIFIED", "PACKAGED"]


class FactoryError(ValueError):
    """Raised when a product job violates the factory contract."""


def _slug(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.casefold()).strip("-")
    if not slug or len(slug) > 60:
        raise FactoryError("Product name must produce a safe 1-60 character slug")
    return slug


def _scan_secrets(value, path="brief"):
    if isinstance(value, dict):
        for key, child in value.items():
            if key.casefold() in FORBIDDEN_KEYS:
                raise FactoryError(f"Sensitive field is forbidden: {path}.{key}")
            _scan_secrets(child, f"{path}.{key}")
    elif isinstance(value, list):
        for index, child in enumerate(value):
            _scan_secrets(child, f"{path}[{index}]")
    elif isinstance(value, str):
        if re.search(r"(?i)(gh[pousr]_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{20,}|-----BEGIN (?:RSA |OPENSSH )?PRIVATE KEY-----)", value):
            raise FactoryError(f"Possible credential material rejected at {path}")


def _unique_object(pairs):
    """Reject duplicate JSON keys instead of silently accepting the last value."""
    result = {}
    for key, value in pairs:
        if key in result:
            raise FactoryError(f"Duplicate JSON key: {key}")
        result[key] = value
    return result


def _load_brief(path: Path) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=_unique_object)
    except (OSError, UnicodeError, json.JSONDecodeError) as exc:
        raise FactoryError(f"Invalid product brief: {exc}") from exc


def validate_brief(brief: dict) -> dict:
    if not isinstance(brief, dict):
        raise FactoryError("Product brief must be a JSON object")
    _scan_secrets(brief)
    unknown = sorted(set(brief) - ALLOWED_BRIEF_KEYS)
    if unknown:
        raise FactoryError("Unknown brief fields: " + ", ".join(unknown))
    required = ("product_name", "summary", "product_type", "audience", "success_metric")
    missing = [key for key in required if not isinstance(brief.get(key), str) or not brief[key].strip()]
    if missing:
        raise FactoryError("Missing required non-empty fields: " + ", ".join(missing))
    if brief["product_type"] not in PRODUCT_TYPES:
        raise FactoryError("Unsupported product_type; allowed: " + ", ".join(sorted(PRODUCT_TYPES)))
    limits = {"product_name": 80, "summary": 500, "audience": 200, "success_metric": 200}
    for key, limit in limits.items():
        if len(brief[key]) > limit:
            raise FactoryError(f"{key} exceeds {limit} characters")
    version = brief.get("version", "0.1.0")
    if not isinstance(version, str) or not re.fullmatch(r"\d+\.\d+\.\d+", version):
        raise FactoryError("version must use MAJOR.MINOR.PATCH")
    brand = brief.get("brand", "TRTT Voyage")
    if not isinstance(brand, str) or not brand.strip() or len(brand) > 80:
        raise FactoryError("brand must be non-empty text of at most 80 characters")
    if any(ord(char) < 32 for char in brand):
        raise FactoryError("brand contains a control character")
    constraints = brief.get("constraints", [])
    if not isinstance(constraints, list) or len(constraints) > 20 or any(
        not isinstance(item, str) or len(item) > 200 or any(ord(char) < 32 for char in item)
        for item in constraints
    ):
        raise FactoryError("constraints must be an array of at most 20 short, printable strings")
    return {**brief, "version": version, "brand": brand.strip(), "constraints": constraints}


def make_plan(brief: dict) -> dict:
    brief = validate_brief(brief)
    return {
        "project_code": "DR-TRTT-OPS-001",
        "product_id": _slug(brief["product_name"]),
        "product_name": brief["product_name"],
        "product_type": brief["product_type"],
        "version": brief["version"],
        "lifecycle": PIPELINE,
        "audience": brief["audience"],
        "success_metric": brief["success_metric"],
        "build_profile": {
            "static_web": "Responsive static web starter; no backend or external service.",
            "content_site": "Accessible editorial starter; content supplied by owner.",
            "saas_blueprint": "Architecture/documentation blueprint only; not a deployable SaaS."
        }[brief["product_type"]],
        "quality_gates": ["brief_valid", "scaffold_complete", "local_checks_pass", "package_created"],
        "safety": {
            "network_access": False, "secret_access": False, "remote_repository_writes": False,
            "publishing": False, "production_deployment": False, "payments": False,
            "overwrite_existing_output": False
        }
    }


def _starter_html(brief: dict) -> str:
    title = html.escape(brief["product_name"], quote=True)
    summary = html.escape(brief["summary"], quote=True)
    audience = html.escape(brief["audience"], quote=True)
    success_metric = html.escape(brief["success_metric"], quote=True)
    brand = html.escape(brief.get("brand", "TRTT Voyage"), quote=True)
    return f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="{summary}">
  <title>{title}</title>
  <style>
    :root {{ color-scheme: light; font-family: system-ui, sans-serif; }}
    body {{ margin: 0; background: #11152D; color: #fff; }}
    main {{ max-width: 760px; margin: 12vh auto; padding: 2rem; }}
    h1 {{ color: #D6A542; }} p {{ line-height: 1.65; }}
    .brand {{ color: #E98BAF; }}
  </style>
</head>
<body>
  <main>
    <p class="brand">{brand}</p>
    <h1>{title}</h1>
    <p>{summary}</p>
    <p>Audience: {audience}</p>
    <p>Success measure: {success_metric}</p>
  </main>
</body>
</html>
"""


def build_product(brief: dict, output_root: Path) -> Path:
    brief = validate_brief(brief)
    plan = make_plan(brief)
    destination = output_root.resolve() / plan["product_id"]
    if destination.exists():
        raise FactoryError("Output already exists; overwrite is disabled: " + str(destination))
    destination.mkdir(parents=True)
    (destination / "manifest.json").write_text(json.dumps(plan, indent=2) + "\n", encoding="utf-8")
    (destination / "product-brief.json").write_text(json.dumps(brief, indent=2) + "\n", encoding="utf-8")
    (destination / "index.html").write_text(_starter_html(brief), encoding="utf-8")
    readme = (
        f"# {brief['product_name']}\n\n{brief['summary']}\n\n"
        f"- Product type: {brief['product_type']}\n- Version: {brief['version']}\n"
        f"- Audience: {brief['audience']}\n- Success metric: {brief['success_metric']}\n\n"
        "## Factory boundary\n\nThis is a generated starter, not a production release. "
        "No network calls, credentials, payments, publishing or deployment are included.\n"
    )
    (destination / "README.md").write_text(readme, encoding="utf-8")
    if brief["product_type"] == "saas_blueprint":
        docs = destination / "docs"
        docs.mkdir()
        (docs / "SAAS-READINESS.md").write_text(
            "# SaaS readiness plan\n\n"
            "This generated artifact is documentation only, not a running SaaS. "
            "Before implementation, design and test authentication, tenant isolation, "
            "authorization, data retention, privacy, backups, observability, billing, "
            "incident response and a threat model. Do not add production credentials here.\n",
            encoding="utf-8"
        )
    job = {
        "job_id": plan["product_id"] + "-" + brief["version"],
        "status": "SCAFFOLDED",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "events": [{"state": "INTAKE"}, {"state": "PLANNED"}, {"state": "SCAFFOLDED"}],
        "external_actions": {"network": False, "repository_write": False, "publish": False, "deploy": False}
    }
    (destination / "job.json").write_text(json.dumps(job, indent=2) + "\n", encoding="utf-8")
    return destination


def verify_product(product_dir: Path) -> dict:
    product_dir = product_dir.resolve()
    required = ["manifest.json", "product-brief.json", "index.html", "README.md", "job.json"]
    missing = [name for name in required if not (product_dir / name).is_file()]
    if missing:
        raise FactoryError("Required scaffold files missing: " + ", ".join(missing))
    manifest = json.loads((product_dir / "manifest.json").read_text(encoding="utf-8"))
    brief = validate_brief(json.loads((product_dir / "product-brief.json").read_text(encoding="utf-8")))
    job = json.loads((product_dir / "job.json").read_text(encoding="utf-8"))
    html = (product_dir / "index.html").read_text(encoding="utf-8")
    if manifest.get("product_id") != _slug(brief["product_name"]):
        raise FactoryError("Manifest identity does not match product brief")
    if "<!doctype html>" not in html.casefold() or 'lang="en"' not in html:
        raise FactoryError("Generated HTML is missing its document type or English language declaration")
    if job.get("status") not in {"SCAFFOLDED", "VERIFIED"}:
        raise FactoryError("Job state cannot enter verification from: " + str(job.get("status")))
    if brief["product_type"] == "saas_blueprint" and not (product_dir / "docs/SAAS-READINESS.md").is_file():
        raise FactoryError("SaaS blueprint readiness document is missing")
    if job["status"] == "SCAFFOLDED":
        job["status"] = "VERIFIED"
        job.setdefault("events", []).append({"state": "VERIFIED"})
        (product_dir / "job.json").write_text(json.dumps(job, indent=2) + "\n", encoding="utf-8")
    return {"decision": "VERIFIED", "product_id": manifest["product_id"], "files_checked": required, "status": "VERIFIED"}


def package_product(product_dir: Path, dist_dir: Path) -> Path:
    product_dir = product_dir.resolve()
    result = verify_product(product_dir)
    manifest = json.loads((product_dir / "manifest.json").read_text(encoding="utf-8"))
    job_path = product_dir / "job.json"
    job = json.loads(job_path.read_text(encoding="utf-8"))
    if job.get("status") != "VERIFIED":
        raise FactoryError("Only VERIFIED products can be packaged")
    dist_dir.mkdir(parents=True, exist_ok=True)
    archive = dist_dir / f"{result['product_id']}-{manifest['version']}.zip"
    if archive.exists():
        raise FactoryError("Package already exists; overwrite is disabled")
    # Validate the complete tree before creating any package artifact. A rejected
    # symlink must never leave behind a partial or apparently valid ZIP.
    paths = sorted(product_dir.rglob("*"))
    for path in paths:
        if path.is_symlink():
            raise FactoryError("Package refuses symbolic links: " + str(path.relative_to(product_dir)))

    fd, temporary_name = tempfile.mkstemp(prefix=archive.name + ".", suffix=".tmp", dir=dist_dir)
    os.close(fd)
    temporary_archive = Path(temporary_name)
    try:
        with zipfile.ZipFile(temporary_archive, "w", zipfile.ZIP_DEFLATED) as bundle:
            for path in paths:
                if path.is_file():
                    bundle.write(path, path.relative_to(product_dir.parent))
        # Hard-link publication is atomic and refuses to overwrite an existing
        # destination, including one created concurrently after the initial check.
        os.link(temporary_archive, archive)
    except OSError:
        raise
    finally:
        temporary_archive.unlink(missing_ok=True)
    notes = dist_dir / f"{result['product_id']}-{manifest['version']}-RELEASE-NOTES.md"
    if notes.exists():
        archive.unlink()
        raise FactoryError("Release notes already exist; overwrite is disabled")
    notes.write_text(
        f"# {manifest['product_name']} {manifest['version']}\n\n"
        "Generated starter package. Verification covers scaffold structure only; "
        "it is not production-ready and has not undergone external browser/device, "
        "security, privacy, legal, market or deployment review.\n",
        encoding="utf-8"
    )
    job["status"] = "PACKAGED"
    job.setdefault("events", []).append({"state": "PACKAGED"})
    job_path.write_text(json.dumps(job, indent=2) + "\n", encoding="utf-8")
    return archive


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    plan_parser = sub.add_parser("plan")
    plan_parser.add_argument("--brief", required=True, type=Path)
    build_parser = sub.add_parser("build")
    build_parser.add_argument("--brief", required=True, type=Path)
    verify_parser = sub.add_parser("verify")
    verify_parser.add_argument("--product", required=True, type=Path)
    package_parser = sub.add_parser("package")
    package_parser.add_argument("--product", required=True, type=Path)
    package_parser.add_argument("--dist", type=Path, default=ROOT / "dist")
    args = parser.parse_args(argv)
    try:
        if args.command in {"plan", "build"}:
            brief = _load_brief(args.brief)
            if args.command == "plan":
                print(json.dumps(make_plan(brief), indent=2))
            else:
                target = build_product(brief, ROOT / "builds")
                print(json.dumps({"decision": "SCAFFOLDED", "path": str(target)}, indent=2))
        elif args.command == "verify":
            print(json.dumps(verify_product(args.product), indent=2))
        else:
            print(json.dumps({"decision": "PACKAGED", "archive": str(package_product(args.product, args.dist))}, indent=2))
    except (OSError, json.JSONDecodeError, FactoryError) as exc:
        print(json.dumps({"decision": "REJECTED", "reason": str(exc)}, indent=2))
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
