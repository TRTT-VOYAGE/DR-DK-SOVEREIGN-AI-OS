#!/usr/bin/env python3
"""Generate safe, deterministic unittest modules from JSON contract fixtures."""
from __future__ import annotations

import argparse
import json
import keyword
import re
import sys
from pathlib import Path
from pprint import pformat

MAX_BYTES = 128 * 1024
MAX_CASES = 100
MAX_DEPTH = 32
OPERATORS = {"exists", "equals", "not_equals", "includes", "type"}
BLOCKED_KEYS = {"__proto__", "prototype", "constructor"}


class TestSpecError(ValueError):
    """Raised when a test-generation specification is invalid."""


def _pointer_parts(pointer: str) -> list[str]:
    if not isinstance(pointer, str) or (pointer and not pointer.startswith("/")):
        raise TestSpecError("path must be an RFC 6901 JSON Pointer")
    if pointer == "":
        return []
    parts = []
    for raw in pointer[1:].split("/"):
        if re.search(r"~(?![01])", raw):
            raise TestSpecError("path contains an invalid JSON Pointer escape")
        part = raw.replace("~1", "/").replace("~0", "~")
        if part in BLOCKED_KEYS:
            raise TestSpecError("path contains a blocked object key")
        parts.append(part)
    if len(parts) > MAX_DEPTH:
        raise TestSpecError("path exceeds maximum depth")
    return parts


def _resolve(fixture, parts):
    current = fixture
    for part in parts:
        if isinstance(current, dict):
            if part not in current:
                return False, None
            current = current[part]
        elif isinstance(current, list):
            if not re.fullmatch(r"0|[1-9][0-9]*", part):
                return False, None
            index = int(part)
            if index >= len(current):
                return False, None
            current = current[index]
        else:
            return False, None
    return True, current


def _kind(value, exists=True):
    if not exists:
        return "missing"
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "boolean"
    if isinstance(value, list):
        return "array"
    if isinstance(value, dict):
        return "object"
    if isinstance(value, str):
        return "string"
    if isinstance(value, (int, float)):
        return "number"
    return "unsupported"


def validate_spec(spec: dict) -> dict:
    if not isinstance(spec, dict):
        raise TestSpecError("spec must be a JSON object")
    try:
        encoded = json.dumps(spec, ensure_ascii=False, allow_nan=False).encode("utf-8")
    except (TypeError, ValueError) as exc:
        raise TestSpecError("spec must contain JSON-safe values only") from exc
    if len(encoded) > MAX_BYTES:
        raise TestSpecError("spec exceeds 128 KB")
    if spec.get("schema_version") != 1:
        raise TestSpecError("schema_version must equal 1")
    title = spec.get("title")
    if not isinstance(title, str) or not title.strip() or len(title) > 120:
        raise TestSpecError("title must contain 1-120 characters")
    fixture = spec.get("fixture")
    if not isinstance(fixture, (dict, list)):
        raise TestSpecError("fixture must be a JSON object or array")
    cases = spec.get("cases")
    if not isinstance(cases, list) or not 1 <= len(cases) <= MAX_CASES:
        raise TestSpecError("cases must contain 1-100 entries")
    seen = set()
    normalized = []
    for case in cases:
        if not isinstance(case, dict):
            raise TestSpecError("each case must be an object")
        case_id = case.get("id")
        if not isinstance(case_id, str) or not re.fullmatch(r"[a-zA-Z][a-zA-Z0-9_-]{0,47}", case_id):
            raise TestSpecError("case id must be a safe identifier")
        if case_id in seen:
            raise TestSpecError("case ids must be unique")
        seen.add(case_id)
        description = case.get("description")
        if not isinstance(description, str) or not description.strip() or len(description) > 200:
            raise TestSpecError("case description must contain 1-200 characters")
        operator = case.get("operator")
        if operator not in OPERATORS:
            raise TestSpecError("unsupported operator")
        if "path" not in case:
            raise TestSpecError("case path is required")
        parts = _pointer_parts(case["path"])
        if operator in {"equals", "not_equals"} and "expected" not in case:
            raise TestSpecError(f"{operator} requires expected")
        if operator == "type" and case.get("expected") not in {"missing", "null", "boolean", "number", "string", "array", "object"}:
            raise TestSpecError("type expected must be a supported JSON type")
        if operator == "includes" and not isinstance(case.get("expected"), (str, list)):
            raise TestSpecError("includes expected must be a string or array")
        normalized.append({**case, "_parts": parts})
    return {"title": title, "fixture": fixture, "cases": normalized}


def _safe_test_name(case_id: str) -> str:
    name = "test_" + re.sub(r"[^a-zA-Z0-9_]", "_", case_id)
    return name if not keyword.iskeyword(name) else name + "_case"


def generate_test_module(spec: dict) -> str:
    spec = validate_spec(spec)
    fixture_literal = pformat(spec["fixture"], width=88, sort_dicts=True)
    lines = [
        '"""Generated deterministic contract tests. Review before running."""',
        "import unittest",
        "",
        f"FIXTURE = {fixture_literal}",
        "",
        "def resolve(root, parts):",
        "    current = root",
        "    for part in parts:",
        "        if isinstance(current, dict):",
        "            if part not in current: return False, None",
        "            current = current[part]",
        "        elif isinstance(current, list):",
        "            if not part.isdigit() or (len(part) > 1 and part.startswith('0')): return False, None",
        "            index = int(part)",
        "            if index >= len(current): return False, None",
        "            current = current[index]",
        "        else:",
        "            return False, None",
        "    return True, current",
        "",
        "class GeneratedContractTests(unittest.TestCase):",
    ]
    for case in spec["cases"]:
        method = _safe_test_name(case["id"])
        parts = repr(case["_parts"])
        operator = case["operator"]
        expected = pformat(case.get("expected"), width=88, sort_dicts=True)
        lines.extend(["", f"    def {method}(self):", f"        exists, actual = resolve(FIXTURE, {parts})"])
        if operator == "exists":
            lines.append("        self.assertTrue(exists, " + repr(case["description"]) + ")")
        elif operator == "equals":
            lines.append(f"        self.assertTrue(exists, {case['description']!r})")
            lines.append(f"        self.assertEqual(actual, {expected})")
        elif operator == "not_equals":
            lines.append(f"        self.assertTrue(not exists or actual != {expected})")
        elif operator == "includes":
            lines.append(f"        self.assertTrue(exists and (({expected} in actual) if isinstance(actual, (str, list)) else False), {case['description']!r})")
        elif operator == "type":
            lines.extend([
                "        actual_type = (",
                "            'missing' if not exists else 'null' if actual is None else",
                "            'boolean' if isinstance(actual, bool) else 'array' if isinstance(actual, list) else",
                "            'object' if isinstance(actual, dict) else 'string' if isinstance(actual, str) else",
                "            'number' if isinstance(actual, (int, float)) else 'unsupported'",
                "        )",
                f"        self.assertEqual(actual_type, {expected})",
            ])
    lines.extend(["", 'if __name__ == "__main__":', "    unittest.main()", ""])
    return "\n".join(lines)


def generate_file(spec_path: Path, output_path: Path) -> Path:
    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    source = generate_test_module(spec)
    output = output_path.resolve()
    if output.exists():
        raise TestSpecError("output exists; overwrite is disabled")
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(source, encoding="utf-8")
    return output


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--spec", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args(argv)
    try:
        path = generate_file(args.spec, args.output)
    except (OSError, json.JSONDecodeError, TestSpecError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2
    print(f"Generated test module: {path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
