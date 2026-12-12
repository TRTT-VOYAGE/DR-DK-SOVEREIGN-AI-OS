#!/usr/bin/env python3
"""Validate the six-domain application workspace layout."""
from __future__ import annotations

import argparse
from pathlib import Path

EXPECTED_DOMAINS = {
    "core-os",
    "developer-tools",
    "creator-media",
    "travel-commerce",
    "games-simulation",
    "saas-mvp",
}


def validate_layout(root: Path) -> list[str]:
    """Return structural violations without modifying the repository."""
    errors: list[str] = []
    app_root = root / "apps"
    workspaces = app_root / "workspaces"

    if not app_root.is_dir():
        return ["apps/ directory is missing"]
    if not workspaces.is_dir():
        return ["apps/workspaces/ directory is missing"]

    app_entries = {p.name for p in app_root.iterdir()}
    if app_entries != {"README.md", "workspaces"}:
        errors.append(
            "apps/ must contain only README.md and workspaces/; "
            f"found: {', '.join(sorted(app_entries))}"
        )

    workspace_entries = {p.name for p in workspaces.iterdir()}
    expected_workspace_entries = EXPECTED_DOMAINS | {"README.md"}
    if workspace_entries != expected_workspace_entries:
        errors.append(
            "apps/workspaces/ must contain README.md and exactly six domain "
            f"folders; found: {', '.join(sorted(workspace_entries))}"
        )

    for domain in sorted(EXPECTED_DOMAINS):
        domain_path = workspaces / domain
        if not domain_path.is_dir():
            errors.append(f"missing domain folder: apps/workspaces/{domain}/")
            continue
        if not (domain_path / "README.md").is_file():
            errors.append(f"missing domain index: apps/workspaces/{domain}/README.md")

        loose_files = sorted(
            p.name for p in domain_path.iterdir()
            if p.is_file() and p.name != "README.md"
        )
        if loose_files:
            errors.append(
                f"loose app files in {domain}/; move them into a product folder: "
                + ", ".join(loose_files)
            )

        products = [p for p in domain_path.iterdir() if p.is_dir()]
        if not products:
            errors.append(f"domain has no product workspace: {domain}/")
        for product in products:
            if not any(p.is_file() for p in product.rglob("*")):
                errors.append(f"empty product workspace: {product.relative_to(root)}")

    required_products = {
        "core-os/app-shell/index.html",
        "saas-mvp/ai-content-engine/index.html",
    }
    for relative in sorted(required_products):
        if not (workspaces / relative).is_file():
            errors.append(f"required app entrypoint missing: apps/workspaces/{relative}")

    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[2])
    args = parser.parse_args()
    errors = validate_layout(args.root.resolve())
    if errors:
        for error in errors:
            print(f"FAIL: {error}")
        return 1
    print("PASS: apps are grouped under exactly six documented domain folders.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
