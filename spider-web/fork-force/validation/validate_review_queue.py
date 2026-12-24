#!/usr/bin/env python3
"""Offline validator for the FORK_FORCE per-repository review queue."""
from __future__ import annotations
import argparse, json, sys
from pathlib import Path
DEFAULT = Path(__file__).resolve().parents[1] / "review-queue-2026-12-24.json"
STATUSES = {"METADATA_PRESENT", "UNRESOLVED_NOASSERTION", "PENDING"}
def validate(data):
    errors=[]
    if not isinstance(data,dict): return ["queue must be an object"]
    if data.get("schema_version")!="1.0.0": errors.append("schema_version must be 1.0.0")
    if data.get("task_id")!="DKLP-0114": errors.append("task_id must be DKLP-0114")
    if data.get("source_audit_id")!="TRTT-SPIDER-FORK-FORCE-METADATA-20261224": errors.append("source audit ID mismatch")
    rows=data.get("rows")
    if not isinstance(rows,list) or len(rows)!=332: return errors+["rows must contain exactly 332 records"]
    names=[]; ids=[]
    for i,row in enumerate(rows):
        p=f"rows[{i}]"
        if not isinstance(row,dict): errors.append(f"{p} must be an object"); continue
        name=row.get("repository"); rid=row.get("repository_id")
        if not isinstance(name,str) or not name.startswith("TRTT-VOYAGE/"): errors.append(f"{p}.repository invalid")
        else: names.append(name)
        if isinstance(rid,bool) or not isinstance(rid,int) or rid<=0: errors.append(f"{p}.repository_id invalid")
        else: ids.append(rid)
        for rel in ("parent","source"):
            v=row.get(rel)
            if not isinstance(v,dict) or not isinstance(v.get("full_name"),str) or not isinstance(v.get("repository_id"),int): errors.append(f"{p}.{rel} identity invalid")
        lm=row.get("licence_metadata")
        if not isinstance(lm,dict) or any(lm.get(k) not in STATUSES for k in ("repository","parent","source")): errors.append(f"{p}.licence_metadata invalid")
        expected="HIGH" if isinstance(lm,dict) and any(lm.get(k)!="METADATA_PRESENT" for k in ("repository","parent","source")) else "STANDARD"
        if row.get("review_priority")!=expected: errors.append(f"{p}.review_priority mismatch")
        if row.get("review_status")!="NOT_STARTED": errors.append(f"{p}.review_status must be NOT_STARTED")
        for field in ("provenance_authorship","commercial_rights","security_review","technical_integration"):
            if row.get(field)!="NOT_ASSESSED": errors.append(f"{p}.{field} must remain NOT_ASSESSED")
        if row.get("permitted_operations")!=["inspect","dry_run"] or row.get("runtime_enabled") is not False: errors.append(f"{p} safety boundary invalid")
    if len(names)!=len(set(names)): errors.append("repository names must be unique")
    if len(ids)!=len(set(ids)): errors.append("repository IDs must be unique")
    if data.get("total_rows")!=332: errors.append("total_rows must be 332")
    counts=data.get("counts",{})
    if counts.get("high_priority")!=sum(r.get("review_priority")=="HIGH" for r in rows): errors.append("high_priority count mismatch")
    if counts.get("standard_priority")!=sum(r.get("review_priority")=="STANDARD" for r in rows): errors.append("standard_priority count mismatch")
    if counts.get("review_not_started")!=332: errors.append("review_not_started count mismatch")
    policy=data.get("policy",{})
    for k in ("provenance_authorship","commercial_rights","security_review","technical_integration"):
        if policy.get(k)!="NOT_ASSESSED": errors.append(f"policy.{k} must remain NOT_ASSESSED")
    if policy.get("source_code_inspection_performed") is not False or policy.get("source_code_copied") is not False or policy.get("runtime_enabled") is not False: errors.append("policy safety boundary invalid")
    return errors
def main():
    parser=argparse.ArgumentParser(); parser.add_argument("queue",nargs="?",type=Path,default=DEFAULT); args=parser.parse_args()
    try: data=json.loads(args.queue.read_text(encoding="utf-8"))
    except (OSError,json.JSONDecodeError) as exc: print(f"ERROR: {exc}",file=sys.stderr); return 2
    errors=validate(data)
    if errors:
        print("\n".join(f"ERROR: {e}" for e in errors)); return 1
    print("PASS: 332 unique repository rows; priority counts and unresolved-state boundaries reconcile.")
    return 0
if __name__=="__main__": raise SystemExit(main())
