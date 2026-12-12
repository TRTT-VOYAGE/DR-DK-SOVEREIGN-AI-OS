#!/usr/bin/env python3
"""Deterministic, planning-only router for the 30 Godown resource candidates."""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
REGISTRY_PATH = ROOT / "governance" / "registry" / "godown-resource-capabilities.json"


def load_registry(path: Path = REGISTRY_PATH) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def route_task(task: str, limit: int = 5, registry: dict[str, Any] | None = None) -> dict[str, Any]:
    """Suggest capability references; never authorise or execute an integration."""
    if not isinstance(task, str) or not task.strip():
        raise ValueError("task must be a non-empty string")
    if limit < 1:
        raise ValueError("limit must be >= 1")

    data = registry or load_registry()
    words = set(re.findall(r"[a-z0-9][a-z0-9-]*", task.lower()))
    matches = []
    for resource in data["resources"]:
        tags = resource["capability_tags"]
        haystack = " ".join(
            [resource["repository"], resource["module_slug"], resource["category"],
             resource["capability_summary"], resource["capability_summary_bn"], *tags]
        ).lower()
        score = sum(1 for word in words if word in haystack)
        if score:
            matches.append((score, resource))

    matches.sort(key=lambda pair: (-pair[0], pair[1]["sequence"]))
    results = []
    for score, resource in matches[:limit]:
        results.append({
            "sequence": resource["sequence"],
            "repository": resource["repository"],
            "category": resource["category"],
            "primary_language": resource["primary_language"],
            "capability_summary": resource["capability_summary"],
            "capability_summary_bn": resource["capability_summary_bn"],
            "score": score,
            "decision": resource["decision"],
            "implementation_status": resource["implementation_status"],
            "execution_allowed": False,
            "runtime_enabled": False,
            "source_code_transferred": False,
            "blocking_risk": resource["blocking_risk"],
        })

    return {
        "task": task,
        "routing_mode": "PLANNING_ONLY",
        "execution_allowed": False,
        "runtime_integrations_enabled": data["summary"]["runtime_integrations_enabled"],
        "matches": results,
        "message": "Suggestions only. Every candidate remains HOLD; no external service or source code is executed.",
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("task", help="Task description to match against registered capabilities")
    parser.add_argument("--limit", type=int, default=5)
    args = parser.parse_args()
    print(json.dumps(route_task(args.task, args.limit), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
