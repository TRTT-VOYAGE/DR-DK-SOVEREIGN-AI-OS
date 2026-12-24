#!/usr/bin/env python3
"""Fail-closed provenance validator for the Four-Pillar logical edge ledger."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
LEDGER_PATH = ROOT / "edge-evidence-ledger.json"
CONTRACT_PATH = ROOT / "four-pillar-resilience.json"
EXPECTED_PR = "https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/691"
EXPECTED_HEAD = "1e0af81b2ab1d17ad6bd4bc5c94bb1bb23b50069"
EXPECTED_MERGE = "2af602da0855ff51bab0cd0fa34824f7c96de26c"
EXPECTED_CONTRACT = "https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/blob/main/loop-boss/resilience/four-pillar-resilience.json"
EXPECTED_COMMIT_URL = "https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/commit/" + EXPECTED_MERGE

def validate(ledger, contract):
    errors = []
    if not isinstance(ledger, dict) or not isinstance(contract, dict):
        return ["ledger and contract must be JSON objects"]
    if ledger.get("schema_version") != "1.0.0":
        errors.append("unsupported ledger schema")
    if ledger.get("status") != "DESIGN_ONLY":
        errors.append("ledger status must remain DESIGN_ONLY")
    if ledger.get("runtime") != "NOT_IMPLEMENTED":
        errors.append("runtime must remain NOT_IMPLEMENTED")
    if ledger.get("parent_pr_url") != EXPECTED_PR:
        errors.append("parent PR provenance mismatch")
    if ledger.get("source_head_sha") != EXPECTED_HEAD:
        errors.append("source head SHA mismatch")
    if ledger.get("merge_commit_sha") != EXPECTED_MERGE:
        errors.append("merge commit SHA mismatch")
    if ledger.get("contract_artifact") != EXPECTED_CONTRACT:
        errors.append("contract artifact reference mismatch")

    contract_edges = contract.get("links")
    if not isinstance(contract_edges, list):
        return errors + ["contract links must be an array"]
    expected = {edge.get("id"): edge for edge in contract_edges if isinstance(edge, dict)}
    if len(expected) != 6 or len(contract_edges) != 6:
        errors.append("source contract must contain exactly six unique links")

    records = ledger.get("edges")
    if not isinstance(records, list):
        return errors + ["edges must be an array"]
    ids = [record.get("id") for record in records if isinstance(record, dict)]
    if len(records) != 6 or len(ids) != 6 or len(set(ids)) != 6:
        errors.append("ledger must contain exactly six unique edge records")

    required_evidence = {EXPECTED_PR, EXPECTED_COMMIT_URL, EXPECTED_CONTRACT}
    for record in records:
        if not isinstance(record, dict):
            errors.append("each edge record must be an object")
            continue
        edge_id = record.get("id")
        source = expected.get(edge_id)
        if source is None:
            errors.append(f"unknown or dangling edge: {edge_id}")
            continue
        if (record.get("from"), record.get("to")) != (source.get("from"), source.get("to")):
            errors.append(f"{edge_id}: endpoints do not match source contract")
        if record.get("bidirectional") is not True:
            errors.append(f"{edge_id}: bidirectional must be true")
        if record.get("verification_level") != "DESIGN_ONLY":
            errors.append(f"{edge_id}: verification level must be DESIGN_ONLY")
        for flag in ("technical_verified", "api_verified", "runtime_verified"):
            if record.get(flag) is not False:
                errors.append(f"{edge_id}: {flag} must remain false")
        refs = record.get("evidence_refs")
        if not isinstance(refs, list) or not required_evidence.issubset(set(refs)):
            errors.append(f"{edge_id}: complete PR/commit/contract evidence is required")
    if set(ids) != set(expected):
        errors.append("ledger edge identities must exactly match the source contract")
    return errors

def main():
    ledger = json.loads(LEDGER_PATH.read_text(encoding="utf-8"))
    contract = json.loads(CONTRACT_PATH.read_text(encoding="utf-8"))
    errors = validate(ledger, contract)
    if errors:
        print("FOUR-PILLAR EDGE EVIDENCE: FAIL")
        print("\n".join("- " + item for item in errors))
        raise SystemExit(1)
    print("FOUR-PILLAR EDGE EVIDENCE: PASS")
    print("6/6 logical edges have exact PR, source-head, merge-commit and contract provenance.")
    print("All six remain DESIGN_ONLY; technical/API/runtime verification is not claimed.")

if __name__ == "__main__":
    main()
