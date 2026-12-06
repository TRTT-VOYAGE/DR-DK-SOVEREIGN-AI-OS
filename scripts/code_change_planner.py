#!/usr/bin/env python3
"""Build a deterministic, review-only plan from a declarative code-change request."""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import PurePosixPath

MAX_CHANGES = 100
MAX_DEPENDENCIES = 500
MAX_TEXT = 500
SAFE_PATH = re.compile(r"^[A-Za-z0-9._/-]+$")


def validate_path(value: str) -> str:
    if not isinstance(value, str) or not value or len(value) > 240 or not SAFE_PATH.fullmatch(value):
        raise ValueError("invalid repository-relative path")
    path = PurePosixPath(value)
    if path.is_absolute() or any(part in {"", ".", ".."} for part in path.parts):
        raise ValueError("path must be relative and cannot traverse directories")
    return value


def build_plan(spec: dict) -> dict:
    if not isinstance(spec, dict):
        raise ValueError("specification must be an object")
    changes = spec.get("changes")
    if not isinstance(changes, list) or not 1 <= len(changes) <= MAX_CHANGES:
        raise ValueError(f"changes must contain 1–{MAX_CHANGES} entries")
    normalized, seen = [], set()
    for index, item in enumerate(changes):
        if not isinstance(item, dict):
            raise ValueError(f"change {index} must be an object")
        path = validate_path(item.get("path"))
        if path in seen:
            raise ValueError(f"duplicate target path: {path}")
        seen.add(path)
        action = item.get("action")
        if action not in {"add", "modify", "delete", "test", "document"}:
            raise ValueError(f"unsupported action for {path}")
        summary = item.get("summary")
        if not isinstance(summary, str) or not summary.strip() or len(summary) > MAX_TEXT:
            raise ValueError(f"summary for {path} must be 1–{MAX_TEXT} characters")
        deps = item.get("depends_on", [])
        if not isinstance(deps, list) or any(not isinstance(d, str) for d in deps):
            raise ValueError(f"depends_on for {path} must be a list of paths")
        normalized.append({"id": path, "path": path, "action": action, "summary": summary.strip(), "depends_on": deps})

    by_path = {item["path"]: item for item in normalized}
    edge_count = 0
    for item in normalized:
        for dep in item["depends_on"]:
            edge_count += 1
            if edge_count > MAX_DEPENDENCIES:
                raise ValueError("too many dependency edges")
            validate_path(dep)
            if dep not in by_path:
                raise ValueError(f"unknown dependency {dep} for {item['path']}")
            if dep == item["path"]:
                raise ValueError(f"self dependency: {dep}")

    # Stable Kahn topological sort; cycles are rejected rather than guessed.
    incoming = {path: set(item["depends_on"]) for path, item in by_path.items()}
    ordered = []
    ready = sorted(path for path, deps in incoming.items() if not deps)
    while ready:
        current = ready.pop(0)
        ordered.append(current)
        for path in sorted(incoming):
            if current in incoming[path]:
                incoming[path].remove(current)
                if not incoming[path] and path not in ordered and path not in ready:
                    ready.append(path)
                    ready.sort()
    if len(ordered) != len(normalized):
        raise ValueError("dependency cycle detected")

    steps = []
    for number, path in enumerate(ordered, 1):
        item = by_path[path]
        steps.append({"step": number, **item})
    return {
        "schema_version": "1.0",
        "status": "PLAN_ONLY",
        "change_count": len(steps),
        "execution_authorized": False,
        "steps": steps,
        "required_gates": [
            "review every proposed path and action",
            "inspect current repository state and existing changes",
            "implement on a feature branch",
            "run focused and repository regression tests",
            "inspect diff and read back committed files",
            "open a pull request for owner review",
        ],
        "prohibited_automatic_actions": ["merge", "deploy", "publish", "change secrets", "delete branches", "modify production settings"],
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("spec", help="JSON file describing proposed changes")
    args = parser.parse_args(argv)
    try:
        with open(args.spec, encoding="utf-8") as handle:
            spec = json.load(handle)
        print(json.dumps(build_plan(spec), indent=2, sort_keys=True))
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        print(json.dumps({"schema_version": "1.0", "status": "INVALID", "error": str(exc)}), file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
