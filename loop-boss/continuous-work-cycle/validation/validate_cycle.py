#!/usr/bin/env python3
"""Offline structural validator for the Continuous Work Cycle engine."""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def load(path):
    with path.open(encoding="utf-8") as f: return json.load(f)
def validate():
    errors=[]
    contract=load(ROOT/"contract.json")
    machine=load(ROOT/"lifecycle/state-machine.json")
    schema=load(ROOT/"schemas/checkpoint.schema.json")
    policy=load(ROOT/"policies/recovery-policy.json")
    example=load(ROOT/"examples/checkpoint.example.json")
    if contract.get("id")!="CONTINUOUS-WORK-CYCLE-ENGINE-001": errors.append("engine ID mismatch")
    if contract.get("actors")!={"assistant":"DIAMOND KING ASSISTANT","controller":"LOOP BOSS","executor":"TRTT LOOP"}: errors.append("actor connections mismatch")
    if contract.get("runtime")!="NOT_IMPLEMENTED": errors.append("runtime status must remain explicit")
    if contract.get("safety",{}).get("background_execution") is not False: errors.append("background execution must be disabled")
    if contract.get("safety",{}).get("unbounded_repeat") is not False: errors.append("unbounded repeat must be disabled")
    if contract.get("safety",{}).get("automatic_authorization_renewal") is not False: errors.append("authorization must not auto-renew")
    if machine.get("initial")!="START": errors.append("initial lifecycle state mismatch")
    if not any(t.get("from")=="NEXT_TASK_READY" and t.get("to")=="START" and "separately accepts" in t.get("when","") for t in machine.get("transitions",[])): errors.append("next-task acceptance gate missing")
    if policy.get("resume",{}).get("exact_head_sha_match") is not True: errors.append("resume must require exact head SHA")
    if policy.get("next_task",{}).get("requires_new_loop_boss_acceptance") is not True: errors.append("new task must require LOOP BOSS acceptance")
    if not set(schema.get("required",[])).issubset(example): errors.append("example misses checkpoint fields")
    if example.get("next_task_state")!="PROPOSED": errors.append("example must not imply accepted authorization")
    if not str(example.get("cycle_id","")).startswith("SYNTHETIC-"): errors.append("example must be synthetic")
    return errors
if __name__=="__main__":
    errors=validate()
    if errors:
        print("CONTINUOUS WORK CYCLE: FAIL")
        print("\n".join("- "+e for e in errors))
        raise SystemExit(1)
    print("CONTINUOUS WORK CYCLE: PASS")
    print("Contract, actor hand-off, bounded lifecycle, recovery gates and synthetic checkpoint validated.")
