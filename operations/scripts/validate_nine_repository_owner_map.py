#!/usr/bin/env python3
"""Validate the canonical live-verified nine-repository DR-DK owner map."""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_PATH = ROOT / "governance" / "registry" / "nine-repository-owner-map.json"
EXPECTED = {
    "TRTT-VOYAGE/TRTT-Voyage-Publishing-Website",
    "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",
    "TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-",
    "TRTT-VOYAGE/TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-",
    "TRTT-VOYAGE/DR-DK-SAAS-NEW",
    "TRTT-VOYAGE/ABU-TAHER",
    "TRTT-VOYAGE/DK-IDEAS-GODOWN",
    "TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT",
    "TRTT-VOYAGE/TRTT-VOYAGE-ALL-BACK-UP",
}
WEIGHTS = {
    "role_and_governance_contract": 10,
    "executable_capability": 25,
    "automated_verification": 20,
    "cross_repository_integration": 25,
    "live_operational_proof": 20,
}


def validate(data: dict) -> list[str]:
    errors: list[str] = []
    rows = data.get("repositories")
    if not isinstance(rows, list):
        return ["repositories must be an array"]
    if data.get("schema_version") != "1.0":
        errors.append("schema_version must be 1.0")
    if data.get("owner") != "TRTT-VOYAGE":
        errors.append("owner must be TRTT-VOYAGE")
    rubric = data.get("readiness_rubric", {})
    if {key: rubric.get(key) for key in WEIGHTS} != WEIGHTS:
        errors.append("readiness rubric weights do not match the fixed 10/25/20/25/20 contract")
    if rubric.get("aggregation") != "unweighted arithmetic mean of the nine repository percentages":
        errors.append("aggregation method must remain the unweighted nine-repository mean")
    names = [row.get("repository") for row in rows if isinstance(row, dict)]
    if len(rows) != 9:
        errors.append(f"expected exactly 9 repositories, found {len(rows)}")
    if set(names) != EXPECTED:
        errors.append(f"repository set mismatch; missing={sorted(EXPECTED - set(names))}; unexpected={sorted(set(names) - EXPECTED)}")
    if len(names) != len(set(names)):
        errors.append("duplicate repository names found")
    ids = [row.get("repository_id") for row in rows if isinstance(row, dict)]
    if any(not isinstance(value, int) for value in ids) or len(ids) != len(set(ids)):
        errors.append("repository IDs must be unique integers")
    scores = []
    for row in rows:
        if not isinstance(row, dict):
            errors.append("each repository record must be an object")
            continue
        name = row.get("repository", "<unknown>")
        if row.get("owner") != "TRTT-VOYAGE":
            errors.append(f"{name}: owner mismatch")
        if row.get("url") != f"https://github.com/{name}":
            errors.append(f"{name}: URL does not match repository identity")
        if row.get("default_branch") != "main":
            errors.append(f"{name}: expected verified main default branch")
        if row.get("visibility") not in {"public", "private"}:
            errors.append(f"{name}: invalid visibility")
        if row.get("archived") is not False:
            errors.append(f"{name}: archived must be explicitly false")
        score = row.get("readiness_percent")
        if not isinstance(score, (int, float)) or isinstance(score, bool) or not 0 <= score <= 100:
            errors.append(f"{name}: readiness_percent must be between 0 and 100")
        else:
            scores.append(score)
        for field in ("role", "latest_evidence", "tests_and_integrations", "blockers"):
            if not row.get(field):
                errors.append(f"{name}: {field} is required")
    vault = next((row for row in rows if isinstance(row, dict) and row.get("repository") == "TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT"), None)
    if vault:
        if vault.get("visibility") == "public" and "VISIBILITY_MISMATCH_PUBLIC_REPOSITORY_DESCRIBED_AS_PRIVATE_VAULT" not in vault.get("security_flags", []):
            errors.append("public private-vault repository must carry an explicit visibility mismatch flag")
    if len(scores) == 9:
        computed = round(sum(scores) / len(scores), 1)
        if data.get("overall_readiness_percent") != computed:
            errors.append(f"overall_readiness_percent must equal computed mean {computed}")
    return errors


def main() -> int:
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_PATH
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError) as exc:
        print(f"REGISTRY_INVALID: {exc}", file=sys.stderr)
        return 2
    errors = validate(data)
    if errors:
        print(json.dumps({"decision": "REJECTED", "errors": errors}, indent=2))
        return 1
    scores = [row["readiness_percent"] for row in data["repositories"]]
    print(json.dumps({
        "decision": "VALIDATED",
        "repositories": len(data["repositories"]),
        "overall_readiness_percent": round(sum(scores) / len(scores), 1),
        "private_repositories": sum(row["visibility"] == "private" for row in data["repositories"]),
        "visibility_mismatches": sum(bool(row.get("security_flags")) for row in data["repositories"]),
        "runtime_enabled": False
    }, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
