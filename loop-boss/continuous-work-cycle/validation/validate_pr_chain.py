#!/usr/bin/env python3
"""Offline validator for evidence-gated, multi-stage PR chains.

Validates a supplied chain record. It does not call GitHub, merge PRs,
persist state, dispatch work, or run a background loop.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXAMPLE = ROOT / "examples" / "pr-chain.example.json"
SHA_RE = re.compile(r"^[0-9a-f]{40}$")
REQUIRED_PHASES = [
    "FIRST_STEP_GATE", "BRIDGE", "STAIR", "SPIDER_WEB",
    "QUALITY_MERGE_GATE", "MERGE", "DEFAULT_BRANCH_READBACK", "LOOP_HANDOFF",
]
VALID_STATUSES = {
    "NOT_STARTED", "IN_PROGRESS", "PASS", "FAIL", "BLOCKED",
    "WAITING_FOR_PLATFORM", "NOT_VERIFIED",
}


def load(path=EXAMPLE):
    with Path(path).open(encoding="utf-8") as handle:
        return json.load(handle)


def validate_chain(record):
    errors = []
    if not isinstance(record, dict):
        return ["chain record must be an object"]
    required = ("chain_id", "task_id", "repository", "pr", "head_sha", "parent", "stages", "merge", "next_task")
    for field in required:
        if field not in record:
            errors.append(f"missing top-level field: {field}")
    if errors:
        return errors

    if not isinstance(record["chain_id"], str) or not record["chain_id"].strip():
        errors.append("chain_id must be a non-empty string")
    if not isinstance(record["task_id"], str) or not record["task_id"].strip():
        errors.append("task_id must be a non-empty string")
    if not isinstance(record["repository"], str) or not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", record["repository"]):
        errors.append("repository must be owner/name")
    if not isinstance(record["head_sha"], str) or not SHA_RE.fullmatch(record["head_sha"]):
        errors.append("head_sha must be a 40-character lowercase SHA")

    pr = record["pr"]
    if not isinstance(pr, dict):
        errors.append("pr must be an object")
        pr = {}
    if not isinstance(pr.get("number"), int) or isinstance(pr.get("number"), bool) or pr.get("number", 0) < 1:
        errors.append("pr.number must be a positive integer")
    if not isinstance(pr.get("url"), str) or not pr.get("url", "").startswith("https://"):
        errors.append("pr.url must be an HTTPS URL")
    elif isinstance(record["repository"], str) and not pr["url"].startswith(f"https://github.com/{record['repository']}/pull/"):
        errors.append("pr.url must belong to the declared repository")
    if not isinstance(pr.get("branch"), str) or not pr.get("branch", "").strip():
        errors.append("pr.branch must be a non-empty string")

    parent = record["parent"]
    if parent is not None:
        if not isinstance(parent, dict):
            errors.append("parent must be null or an object")
        else:
            if not isinstance(parent.get("pr_url"), str) or not parent.get("pr_url", "").startswith("https://"):
                errors.append("parent.pr_url must be an HTTPS URL")
            if not isinstance(parent.get("merge_sha"), str) or not SHA_RE.fullmatch(parent.get("merge_sha", "")):
                errors.append("parent.merge_sha must be a 40-character lowercase SHA")

    stages = record["stages"]
    if not isinstance(stages, list) or len(stages) < 10:
        errors.append("stages must contain at least ten ordered checkpoints")
        return errors
    stage_ids, stage_types = [], []
    for index, stage in enumerate(stages, start=1):
        if not isinstance(stage, dict):
            errors.append(f"stage {index} must be an object")
            continue
        if stage.get("sequence") != index:
            errors.append(f"stage {index}: sequence must be contiguous and equal to {index}")
        sid = stage.get("stage_id")
        if not isinstance(sid, str) or not sid.strip():
            errors.append(f"stage {index}: stage_id must be non-empty")
        else:
            stage_ids.append(sid)
        stype = stage.get("stage_type")
        if stype not in REQUIRED_PHASES:
            errors.append(f"stage {index}: unknown stage_type {stype!r}")
        else:
            stage_types.append(stype)
        status = stage.get("status")
        if not isinstance(status, str) or status not in VALID_STATUSES:
            errors.append(f"stage {index}: invalid status {status!r}")
        refs = stage.get("evidence_refs")
        if not isinstance(refs, list) or any(not isinstance(ref, str) or not ref.strip() for ref in (refs if isinstance(refs, list) else [])):
            errors.append(f"stage {index}: evidence_refs must be an array of non-empty strings")
        elif status == "PASS" and not refs:
            errors.append(f"stage {index}: PASS requires at least one evidence reference")

    if len(stage_ids) != len(set(stage_ids)):
        errors.append("stage_id values must be unique")
    if stage_types:
        collapsed = []
        for stage_type in stage_types:
            if not collapsed or collapsed[-1] != stage_type:
                collapsed.append(stage_type)
        if collapsed != REQUIRED_PHASES:
            errors.append("stage order must be FIRST_STEP_GATE → one or more BRIDGE → one or more STAIR → SPIDER_WEB → QUALITY_MERGE_GATE → MERGE → DEFAULT_BRANCH_READBACK → LOOP_HANDOFF")
        for stage_type in ("FIRST_STEP_GATE", "SPIDER_WEB", "QUALITY_MERGE_GATE", "MERGE", "DEFAULT_BRANCH_READBACK", "LOOP_HANDOFF"):
            if stage_types.count(stage_type) != 1:
                errors.append(f"{stage_type} must occur exactly once")
        if stage_types.count("BRIDGE") < 1 or stage_types.count("STAIR") < 1:
            errors.append("at least one BRIDGE and one STAIR checkpoint are required")

    blocked = False
    for index, stage in enumerate(stages, start=1):
        if not isinstance(stage, dict):
            blocked = True
            continue
        status = stage.get("status")
        if blocked and status != "NOT_STARTED":
            errors.append(f"stage {index}: downstream stage cannot start before every predecessor PASS")
        if status != "PASS":
            blocked = True

    merge = record["merge"]
    if not isinstance(merge, dict):
        errors.append("merge must be an object")
        merge = {}
    merged, merge_sha = merge.get("merged"), merge.get("merge_sha")
    readback_sha = merge.get("default_branch_readback_sha")
    if not isinstance(merged, bool):
        errors.append("merge.merged must be boolean")
    if merged is False and merge_sha is not None:
        errors.append("unmerged chain must not carry a merge_sha")
    merge_stage = next((s for s in stages if isinstance(s, dict) and s.get("stage_type") == "MERGE"), {})
    readback_stage = next((s for s in stages if isinstance(s, dict) and s.get("stage_type") == "DEFAULT_BRANCH_READBACK"), {})
    loop_stage = next((s for s in stages if isinstance(s, dict) and s.get("stage_type") == "LOOP_HANDOFF"), {})
    if merged is True:
        if not isinstance(merge_sha, str) or not SHA_RE.fullmatch(merge_sha):
            errors.append("merged=true requires a valid merge_sha")
        if merge_stage.get("status") != "PASS":
            errors.append("merge metadata cannot claim success unless MERGE stage is PASS")
    elif merge_stage.get("status") == "PASS":
        errors.append("MERGE stage PASS requires merge.merged=true and a merge SHA")
    if readback_stage.get("status") == "PASS":
        if not isinstance(readback_sha, str) or not SHA_RE.fullmatch(readback_sha):
            errors.append("DEFAULT_BRANCH_READBACK PASS requires a valid read-back SHA")
        if readback_sha != merge_sha:
            errors.append("default-branch read-back SHA must equal the confirmed merge SHA")
    next_task = record["next_task"]
    if not isinstance(next_task, dict):
        errors.append("next_task must be an object")
        next_task = {}
    if loop_stage.get("status") == "PASS":
        if readback_stage.get("status") != "PASS":
            errors.append("LOOP_HANDOFF cannot PASS before default-branch read-back PASS")
        if next_task.get("status") != "PROPOSED":
            errors.append("LOOP_HANDOFF PASS requires a distinct next-task proposal")
        else:
            if not isinstance(next_task.get("task_id"), str) or not next_task.get("task_id", "").strip() or next_task.get("task_id") == record["task_id"]:
                errors.append("next-task proposal must have a distinct non-empty task_id")
            if next_task.get("parent_pr_url") != pr.get("url"):
                errors.append("next-task proposal must reference the completed parent PR URL")
            if next_task.get("parent_merge_sha") != merge_sha:
                errors.append("next-task proposal must reference the confirmed parent merge SHA")
    elif next_task.get("status") == "PROPOSED":
        errors.append("a next-task proposal cannot be recorded before LOOP_HANDOFF PASS")
    elif next_task.get("status") == "NONE" and any(next_task.get(field) is not None for field in ("task_id", "parent_pr_url", "parent_merge_sha")):
        errors.append("next_task status NONE requires all proposal fields to be null")
    return errors


def validate(path=EXAMPLE):
    return validate_chain(load(path))


if __name__ == "__main__":
    problems = validate(sys.argv[1] if len(sys.argv) > 1 else EXAMPLE)
    if problems:
        print("PR CHAIN VALIDATION: FAIL")
        for problem in problems:
            print(f"- {problem}")
        raise SystemExit(1)
    print("PR CHAIN VALIDATION: PASS")
    print("Ordered stages, predecessor gates, merge/read-back proof and Child lineage validated.")
