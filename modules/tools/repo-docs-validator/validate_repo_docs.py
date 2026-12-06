#!/usr/bin/env python3
"""Check that a repository README links to its core contributor resources."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit

REQUIRED_RESOURCES = (
    "CODE_OF_CONDUCT.md",
    "CONTRIBUTING.md",
    "SECURITY.md",
    "LICENSE",
    "FORKING.md",
)
MARKDOWN_LINK = re.compile(r"\[[^\]]+\]\(([^)]+)\)")


def audit_repository(root: Path) -> dict[str, list[str] | bool]:
    """Return missing files and missing README links without network access."""
    readme = root / "README.md"
    missing_files = [name for name in ("README.md", *REQUIRED_RESOURCES)
                     if not (root / name).is_file()]
    links: set[str] = set()

    if readme.is_file():
        for raw_target in MARKDOWN_LINK.findall(readme.read_text(encoding="utf-8")):
            target = unquote(urlsplit(raw_target.strip()).path)
            if not target:
                continue
            normalized = Path(target).as_posix().lstrip("./")
            links.add(normalized)

    missing_links = [name for name in REQUIRED_RESOURCES if name not in links]
    return {
        "ok": not missing_files and not missing_links,
        "missing_files": missing_files,
        "missing_readme_links": missing_links,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path.cwd())
    args = parser.parse_args()
    result = audit_repository(args.root.resolve())
    print(json.dumps(result, indent=2))
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
