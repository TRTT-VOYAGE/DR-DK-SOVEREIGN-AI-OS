#!/usr/bin/env python3
"""Compare the C ABI call with equivalent Python UTF-8 validation.

This is a microbenchmark, not an end-to-end Brain/Ollama benchmark.
Results are machine- and runtime-specific; no speedup is assumed.
"""
from __future__ import annotations

import argparse
import ctypes
import json
import platform
import statistics
import time
from pathlib import Path


def python_validate(text: str, max_bytes: int) -> bool:
    if not text:
        return False
    encoded = text.encode("utf-8")
    return len(encoded) <= max_bytes and b"\x00" not in encoded


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--library", required=True)
    parser.add_argument("--iterations", type=int, default=250000)
    parser.add_argument("--rounds", type=int, default=5)
    args = parser.parse_args()
    if args.iterations < 1 or args.rounds < 1:
        raise SystemExit("iterations and rounds must be positive")

    library_path = Path(args.library).resolve()
    lib = ctypes.CDLL(str(library_path))
    lib.drdk_validate_utf8.argtypes = [
        ctypes.POINTER(ctypes.c_uint8), ctypes.c_size_t, ctypes.c_size_t
    ]
    lib.drdk_validate_utf8.restype = ctypes.c_int

    text = "DR-DK native core — বাংলা validation payload"
    payload = text.encode("utf-8")
    buffer = (ctypes.c_uint8 * len(payload)).from_buffer_copy(payload)
    max_bytes = 32000

    if lib.drdk_validate_utf8(buffer, len(payload), max_bytes) != 0:
        raise SystemExit("C implementation rejected benchmark fixture")
    if not python_validate(text, max_bytes):
        raise SystemExit("Python implementation rejected benchmark fixture")

    c_rates, py_rates = [], []
    for _ in range(args.rounds):
        start = time.perf_counter()
        for _ in range(args.iterations):
            if lib.drdk_validate_utf8(buffer, len(payload), max_bytes) != 0:
                raise RuntimeError("C validation unexpectedly failed")
        c_rates.append(args.iterations / (time.perf_counter() - start))

        start = time.perf_counter()
        for _ in range(args.iterations):
            if not python_validate(text, max_bytes):
                raise RuntimeError("Python validation unexpectedly failed")
        py_rates.append(args.iterations / (time.perf_counter() - start))

    c_ops = statistics.median(c_rates)
    py_ops = statistics.median(py_rates)
    report = {
        "platform": platform.platform(),
        "machine": platform.machine(),
        "python": platform.python_version(),
        "iterations_per_round": args.iterations,
        "rounds": args.rounds,
        "c_ctypes_ops_per_second_median": round(c_ops, 2),
        "python_fallback_ops_per_second_median": round(py_ops, 2),
        "ctypes_to_python_ratio": round(c_ops / py_ops, 3) if py_ops else None,
        "scope": "UTF-8 input validation microbenchmark only; excludes model inference and full application overhead",
    }
    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
