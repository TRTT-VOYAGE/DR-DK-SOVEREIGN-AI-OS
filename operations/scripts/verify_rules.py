#!/usr/bin/env python3
"""Scan changed tracked text files for common credential-shaped patterns.

This is a defense-in-depth heuristic, not a complete secret scanner. GitHub
secret scanning/push protection and provider-specific scanners remain needed.
"""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

MAX_FILE_BYTES = 2 * 1024 * 1024
SECRET_PATTERNS = (
    re.compile(re.escape("ghp" + "_") + r"[A-Za-z0-9]{36}"),
    re.compile(re.escape("github" + "_pat" + "_") + r"[A-Za-z0-9_]{20,}"),
    re.compile(re.escape("sk" + "-") + r"[A-Za-z0-9]{32,}"),
    re.compile(re.escape("AIza") + r"[0-9A-Za-z_-]{35}"),
)


def find_secret_matches(text: str) -> list[str]:
    """Return names of credential patterns found without echoing secret data."""
    labels = ("GitHub classic token", "GitHub fine-grained token",
              "API key pattern", "Google API key")
    return [label for pattern, label in zip(SECRET_PATTERNS, labels)
            if pattern.search(text)]


def changed_paths(base: str | None) -> list[Path]:
    if base:
        command = ["git", "diff", "--name-only", "-z", "--diff-filter=ACMRT",
                   f"{base}...HEAD"]
    else:
        command = ["git", "ls-files", "-z"]
    result = subprocess.run(command, check=True, stdout=subprocess.PIPE)
    return [Path(item.decode("utf-8", errors="surrogateescape"))
            for item in result.stdout.split(b"\0") if item]


def scan_path(path: Path) -> list[str]:
    try:
        if path.is_symlink() or not path.is_file():
            return []
        raw = path.read_bytes()
    except OSError as exc:
        return [f"READ ERROR: {path}: {exc}"]
    if len(raw) > MAX_FILE_BYTES:
        return [f"SKIPPED (over 2 MiB limit): {path}"]
    if b"\0" in raw:
        return []
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError:
        return []
    matches = find_secret_matches(text)
    return [f"SECURITY BLOCK: {label} detected in {path}" for label in matches]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", help="base ref for scanning only changed files")
    args = parser.parse_args()
    try:
        paths = changed_paths(args.base)
    except subprocess.CalledProcessError as exc:
        print(f"BLOCKED: unable to enumerate tracked files (exit {exc.returncode})")
        return 2

    findings = []
    for path in paths:
        findings.extend(scan_path(path))

    if findings:
        for finding in findings:
            print(finding)
        return 1
    print(f"PASS: scanned {len(paths)} tracked path(s); no configured credential patterns found.")
    print("LIMITATION: heuristic scan only; rejects oversized files, skips binary/undecodable files, and cannot prove zero secrets.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
