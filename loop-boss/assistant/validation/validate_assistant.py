#!/usr/bin/env python3
"""Offline DIAMOND KING ASSISTANT contract validator; no network or writes."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
def load(path):
    with path.open(encoding="utf-8") as f: return json.load(f)
def validate():
    errors=[]
    contract=load(ROOT/"contract.json")
    policy=load(ROOT/"policies/operating-policy.json")
    schema=load(ROOT/"interfaces/task-envelope.schema.json")
    example=load(ROOT/"examples/task-envelope.example.json")
    if contract.get("id")!="DIAMOND-KING-ASSISTANT-001": errors.append("assistant contract ID mismatch")
    if contract.get("role")!="AI_EXECUTION_PARTNER": errors.append("assistant role mismatch")
    if contract.get("controller",{}).get("id")!="LOOP BOSS": errors.append("LOOP BOSS controller missing")
    if contract.get("executor",{}).get("id")!="TRTT LOOP": errors.append("TRTT LOOP executor missing")
    if contract.get("executor",{}).get("phases")!=["CONNECT","PLAN","BUILD","CHECK","VERIFY","REPORT","REPEAT"]: errors.append("TRTT LOOP phases mismatch")
    for key in ("assistant_self_approval","assistant_merge","direct_default_branch_write","force_push","branch_deletion","secret_export","deployment","publication","background_execution","unbounded_repeat"):
        if contract.get("safety",{}).get(key) is not False: errors.append(f"safety.{key} must be false")
    if policy.get("authority",{}).get("owner")!="ABU TAHER": errors.append("Owner identity mismatch")
    if policy.get("authority",{}).get("assistant_may_merge") is not False: errors.append("assistant merge must remain false")
    if policy.get("trigger",{}).get("sessions_per_invocation")!=1: errors.append("trigger must remain bounded to one session")
    required=set(schema.get("required",[]))
    if not required.issubset(example): errors.append("synthetic example misses required task fields")
    if example.get("requested_by")!="ABU TAHER": errors.append("synthetic example requester mismatch")
    if not str(example.get("authorization_ref","")).startswith("SYNTHETIC-"): errors.append("example must not imply real authorization")
    return errors
if __name__=="__main__":
    problems=validate()
    if problems:
        print("DIAMOND KING ASSISTANT STRUCTURE: FAIL")
        print("\n".join("- "+p for p in problems))
        raise SystemExit(1)
    print("DIAMOND KING ASSISTANT STRUCTURE: PASS")
    print("Role, boundaries, controller/executor hand-off, schema and synthetic example validated.")
