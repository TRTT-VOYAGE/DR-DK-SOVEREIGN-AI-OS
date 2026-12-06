#!/usr/bin/env python3
"""Read-only, deterministic capability evidence ledger."""
from __future__ import annotations
import argparse, json, sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DEFAULTS = [ROOT / "registry/engine-map.json", ROOT / "registry/godown-resource-capabilities.json", ROOT / "config/dk-100-trigger-registry.json"]

def obj(value: Any, label: str) -> dict[str, Any]:
    if not isinstance(value, dict): raise ValueError(f"{label} must be an object")
    return value

def rows(doc: dict[str, Any], key: str, label: str) -> list[dict[str, Any]]:
    value = doc.get(key)
    if not isinstance(value, list) or any(not isinstance(x, dict) for x in value):
        raise ValueError(f"{label}.{key} must be an array of objects")
    return value

def text_value(value: Any, label: str) -> str:
    if not isinstance(value, str) or not value.strip(): raise ValueError(f"{label} must be non-empty text")
    return value.strip()

def record(cid: str, kind: str, name: str, repo: str | None, desc: str, source: str,
           status: str, runtime: bool, decision: str, extra: dict[str, Any] | None = None) -> dict[str, Any]:
    item = {"capability_id": cid, "source_kind": kind, "name": name, "repository": repo,
            "description": desc, "source_registry": source, "implementation_status": status,
            "evidence_level": "REGISTRY_DECLARATION", "evidence_status": "NOT_INDEPENDENTLY_VERIFIED",
            "evidence_refs": [source], "runtime_enabled": runtime, "execution_allowed": False,
            "decision": decision}
    if extra: item.update(extra)
    return item

def build_ledger(engine_map: dict[str, Any], godown: dict[str, Any], triggers_doc: dict[str, Any]) -> dict[str, Any]:
    engine_map, godown, triggers_doc = obj(engine_map, "engine_map"), obj(godown, "godown"), obj(triggers_doc, "triggers")
    result = []
    for row in rows(engine_map, "engines", "engine_map"):
        ident = text_value(row.get("id"), "engine.id")
        runtime = row.get("runtime_enabled", False)
        if not isinstance(runtime, bool): raise ValueError(f"engine {ident}: runtime_enabled must be boolean")
        repo = row.get("repository")
        if repo is not None: repo = text_value(repo, f"engine {ident}.repository")
        result.append(record(f"engine:{ident}", "engine", ident, repo, text_value(row.get("role"), f"engine {ident}.role"),
            "registry/engine-map.json", text_value(row.get("status", "NOT_RECORDED"), f"engine {ident}.status"),
            runtime, "HOLD", {"connection_mode": row.get("connection_mode"), "allowed_operations": row.get("allowed_operations", [])}))
    for row in rows(godown, "resources", "godown"):
        seq = row.get("sequence")
        if not isinstance(seq, int) or isinstance(seq, bool) or seq < 1: raise ValueError("resource sequence must be a positive integer")
        repo = text_value(row.get("repository"), f"resource {seq}.repository")
        runtime, execution = row.get("runtime_enabled"), row.get("execution_allowed")
        if not isinstance(runtime, bool) or not isinstance(execution, bool): raise ValueError(f"resource {seq}: flags must be boolean")
        if execution: raise ValueError(f"resource {seq}: planning-only source cannot be execution-enabled")
        result.append(record(f"godown:{seq}", "godown_resource", repo, repo, text_value(row.get("capability_summary"), f"resource {seq}.summary"),
            "registry/godown-resource-capabilities.json", text_value(row.get("implementation_status", "NOT_RECORDED"), f"resource {seq}.status"),
            runtime, text_value(row.get("decision", "HOLD"), f"resource {seq}.decision"),
            {"category": row.get("category"), "rights_gate": row.get("rights_gate"), "integration_mode": row.get("integration_mode"), "execution_allowed": execution}))
    for row in rows(triggers_doc, "triggers", "trigger_registry"):
        ident = row.get("id")
        if not isinstance(ident, int) or isinstance(ident, bool) or ident < 1: raise ValueError("trigger id must be positive integer")
        key = text_value(row.get("key"), f"trigger {ident}.key")
        status = text_value(row.get("status", "NOT_RECORDED"), f"trigger {ident}.status")
        runtime = row.get("runtime_enabled", False)
        if not isinstance(runtime, bool): raise ValueError(f"trigger {ident}: runtime_enabled must be boolean")
        result.append(record(f"trigger:{ident}", "trigger", key, None, text_value(row.get("title"), f"trigger {ident}.title"),
            "config/dk-100-trigger-registry.json", status, runtime,
            "DOCUMENTED_IMPLEMENTATION" if status == "implemented" else "HOLD",
            {"trigger_id": ident, "execution_mode": row.get("execution_mode", "not_implemented"),
             "owner_approval_required": row.get("owner_approval_required", True), "acceptance_criteria": row.get("acceptance", [])}))
    result.sort(key=lambda x: (x["source_kind"], x["capability_id"]))
    counts = {"total_records": len(result), "engine_records": sum(x["source_kind"] == "engine" for x in result),
        "godown_resource_records": sum(x["source_kind"] == "godown_resource" for x in result),
        "trigger_records": sum(x["source_kind"] == "trigger" for x in result),
        "declared_runtime_enabled": sum(x["runtime_enabled"] for x in result),
        "execution_allowed": sum(x["execution_allowed"] for x in result),
        "independently_verified": 0, "not_independently_verified": len(result)}
    return {"schema_version": "1.0.0", "project_code": "DR-TRTT-OPS-001", "ledger": "T-40 Capability Evidence Ledger",
        "mode": "READ_ONLY_REGISTRY_EVIDENCE", "runtime_enabled": False,
        "policy": {"registry_declaration_is_runtime_proof": False, "documentation_is_execution_proof": False,
        "ci_contract_is_production_proof": False, "capability_registration_grants_permissions": False,
        "automatic_rights_or_promotion_approval": False, "unverified_capabilities_remain_unverified": True},
        "source_files": ["registry/engine-map.json", "registry/godown-resource-capabilities.json", "config/dk-100-trigger-registry.json"],
        "counts": counts, "records": result}

def validate_ledger(ledger: dict[str, Any]) -> list[str]:
    errors = []
    if ledger.get("runtime_enabled") is not False: errors.append("ledger runtime_enabled must remain false")
    policy = ledger.get("policy", {})
    for key in ("registry_declaration_is_runtime_proof", "documentation_is_execution_proof", "ci_contract_is_production_proof",
                "capability_registration_grants_permissions", "automatic_rights_or_promotion_approval"):
        if policy.get(key) is not False: errors.append(f"policy.{key} must be false")
    if policy.get("unverified_capabilities_remain_unverified") is not True: errors.append("unverified status must be preserved")
    items = ledger.get("records")
    if not isinstance(items, list): return errors + ["records must be an array"]
    ids = [x.get("capability_id") for x in items if isinstance(x, dict)]
    if len(ids) != len(items) or any(not isinstance(x, str) for x in ids): errors.append("each record needs a string capability_id")
    elif len({x.casefold() for x in ids}) != len(ids): errors.append("capability_id values must be unique")
    counts = ledger.get("counts", {})
    if counts.get("total_records") != len(items): errors.append("total_records mismatch")
    for kind, field in (("engine", "engine_records"), ("godown_resource", "godown_resource_records"), ("trigger", "trigger_records")):
        if counts.get(field) != sum(isinstance(x, dict) and x.get("source_kind") == kind for x in items): errors.append(f"{field} mismatch")
    if counts.get("execution_allowed") != sum(isinstance(x, dict) and x.get("execution_allowed") is True for x in items): errors.append("execution_allowed mismatch")
    if counts.get("independently_verified") != 0: errors.append("registry-only evidence cannot be verified")
    if counts.get("not_independently_verified") != len(items): errors.append("all records must remain unverified")
    for item in items:
        if not isinstance(item, dict): continue
        if item.get("evidence_level") != "REGISTRY_DECLARATION": errors.append(f"{item.get('capability_id')}: evidence level invalid")
        if item.get("evidence_status") != "NOT_INDEPENDENTLY_VERIFIED": errors.append(f"{item.get('capability_id')}: registry-only evidence cannot be marked verified")
        if item.get("execution_allowed") is not False: errors.append(f"{item.get('capability_id')}: execution must remain disabled")
        if not isinstance(item.get("evidence_refs"), list) or not item["evidence_refs"]: errors.append(f"{item.get('capability_id')}: evidence reference missing")
    return errors

def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine-map", type=Path, default=DEFAULTS[0])
    parser.add_argument("--godown-registry", type=Path, default=DEFAULTS[1])
    parser.add_argument("--trigger-registry", type=Path, default=DEFAULTS[2])
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    try:
        docs = [json.loads(p.read_text(encoding="utf-8")) for p in (args.engine_map, args.godown_registry, args.trigger_registry)]
        ledger = build_ledger(*docs)
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        print(f"FAIL: {exc}", file=sys.stderr); return 2
    errors = validate_ledger(ledger)
    if errors: print("\n".join(f"FAIL: {e}" for e in errors), file=sys.stderr); return 1
    rendered = json.dumps(ledger, indent=2, ensure_ascii=False) + "\n"
    if args.output:
        args.output.write_text(rendered, encoding="utf-8")
        print(json.dumps({"result": "PASS", "counts": ledger["counts"]}, sort_keys=True))
    else: sys.stdout.write(rendered)
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
