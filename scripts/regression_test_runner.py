#!/usr/bin/env python3
"""Run the repository's standard Python regression suite with a bounded timeout.

The runner deliberately accepts no shell command or executable override. It invokes
only the current Python interpreter and unittest discovery from the repository root.
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_TEST_DIR = "tests"
MAX_TIMEOUT_SECONDS = 900


def validate_test_dir(value: str) -> Path:
    candidate = Path(value)
    if candidate.is_absolute() or any(part in {"..", "."} for part in candidate.parts):
        raise argparse.ArgumentTypeError("test directory must be a repository-relative path without traversal")
    resolved = (ROOT / candidate).resolve()
    if ROOT not in resolved.parents or not resolved.is_dir():
        raise argparse.ArgumentTypeError("test directory must exist inside the repository")
    return resolved


def run_regression_suite(test_dir: Path, timeout: int = 300) -> dict:
    if not isinstance(timeout, int) or isinstance(timeout, bool) or not 1 <= timeout <= MAX_TIMEOUT_SECONDS:
        raise ValueError(f"timeout must be between 1 and {MAX_TIMEOUT_SECONDS} seconds")
    resolved = test_dir.resolve()
    if ROOT not in resolved.parents or not resolved.is_dir():
        raise ValueError("test directory must be an existing directory inside the repository")
    relative = resolved.relative_to(ROOT)
    command = [sys.executable, "-m", "unittest", "discover", "-s", str(relative), "-v"]
    started = time.monotonic()
    try:
        completed = subprocess.run(command, cwd=ROOT, capture_output=True, text=True, timeout=timeout, check=False, shell=False)
        return {"schema_version":"1.0", "status":"PASS" if completed.returncode == 0 else "FAIL", "return_code":completed.returncode, "duration_seconds":round(time.monotonic()-started,3), "timeout_seconds":timeout, "command":command, "stdout":completed.stdout, "stderr":completed.stderr}
    except subprocess.TimeoutExpired as exc:
        return {"schema_version":"1.0", "status":"TIMEOUT", "return_code":None, "duration_seconds":round(time.monotonic()-started,3), "timeout_seconds":timeout, "command":command, "stdout":exc.stdout.decode(errors="replace") if isinstance(exc.stdout,bytes) else (exc.stdout or ""), "stderr":exc.stderr.decode(errors="replace") if isinstance(exc.stderr,bytes) else (exc.stderr or "")}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--tests", default=DEFAULT_TEST_DIR, help="repository-relative unittest discovery directory")
    parser.add_argument("--timeout", type=int, default=300, help=f"maximum runtime in seconds (1-{MAX_TIMEOUT_SECONDS})")
    parser.add_argument("--json", action="store_true", help="print a machine-readable result")
    args = parser.parse_args(argv)
    try:
        result = run_regression_suite(validate_test_dir(args.tests), args.timeout)
    except (argparse.ArgumentTypeError, ValueError) as exc:
        parser.error(str(exc))
    if args.json:
        print(json.dumps(result, sort_keys=True))
    else:
        print(f"Regression suite: {result['status']} ({result['duration_seconds']}s)")
        if result["stdout"]: print(result["stdout"], end="")
        if result["stderr"]: print(result["stderr"], file=sys.stderr, end="")
    return 0 if result["status"] == "PASS" else 1


if __name__ == "__main__":
    raise SystemExit(main())
