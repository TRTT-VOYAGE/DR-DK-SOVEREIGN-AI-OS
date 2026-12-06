#!/usr/bin/env python3
"""Record a transfer receipt in the same PR that carries the approved files."""
from __future__ import annotations
import argparse, json, re
from pathlib import Path
from typing import Any
from scripts.promote_godown_resource import validate_candidate, expected_destination_root

SHA_RE=re.compile(r"^[0-9a-f]{40}$")

class ReceiptError(ValueError):
    pass

def record_transfer(manifest:dict[str,Any],resource_id:str,transfer_commit:str,root:Path)->dict[str,Any]:
    if not SHA_RE.fullmatch(transfer_commit):
        raise ReceiptError("transfer_commit must be a full 40-character SHA")
    try:
        validate_candidate(manifest,resource_id)
    except ValueError as exc:
        raise ReceiptError(f"promotion approval gate failed: {exc}") from exc
    matches=[c for c in manifest.get("candidates",[]) if str(c.get("repository_id"))==str(resource_id)]
    if len(matches)!=1:
        raise ReceiptError("resource ID must match exactly one candidate")
    candidate=matches[0]
    if candidate.get("decision")!="APPROVED" or candidate.get("transfer_status")!="NOT_TRANSFERRED":
        raise ReceiptError("only an approved, not-yet-transferred candidate can receive a transfer receipt")
    files=candidate.get("files",[])
    if not files:
        raise ReceiptError("transfer receipt requires the approved file allowlist")
    paths=[]
    for item in files:
        destination=item.get("destination_path")
        if not isinstance(destination,str) or not destination.startswith(expected_destination_root(candidate)):
            raise ReceiptError("invalid transfer destination in approved file list")
        if not (root/destination).is_file():
            raise ReceiptError(f"transferred file missing from working tree: {destination}")
        paths.append(destination)
    if len(paths)!=len(set(paths)):
        raise ReceiptError("duplicate transfer destinations")
    candidate["transfer_status"]="TRANSFERRED"
    candidate["transfer_commit"]=transfer_commit
    candidate["transfer_paths"]=paths
    summary=manifest.setdefault("summary",{})
    summary["candidate_count"]=len(manifest.get("candidates",[]))
    summary["approved_count"]=sum(c.get("decision")=="APPROVED" for c in manifest["candidates"])
    summary["transferred_count"]=sum(c.get("transfer_status")=="TRANSFERRED" for c in manifest["candidates"])
    return candidate

def main()->int:
    parser=argparse.ArgumentParser()
    parser.add_argument("--manifest",default="registry/godown-transfer-approvals.json")
    parser.add_argument("--resource-id",required=True)
    parser.add_argument("--transfer-commit",required=True)
    parser.add_argument("--root",default=".")
    args=parser.parse_args()
    path=Path(args.manifest)
    try:
        manifest=json.loads(path.read_text(encoding="utf-8"))
        candidate=record_transfer(manifest,args.resource_id,args.transfer_commit,Path(args.root))
        path.write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf-8")
    except (OSError,json.JSONDecodeError,ReceiptError) as exc:
        print(f"BLOCKED: {exc}")
        return 2
    print(f"PASS: transfer receipt recorded for {candidate['repository']} ({len(candidate['transfer_paths'])} paths)")
    return 0

if __name__=="__main__":
    raise SystemExit(main())
