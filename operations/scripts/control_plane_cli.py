#!/usr/bin/env python3
"""DR-DK control-plane task intake and policy CLI."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from control_plane.policy_engine import ControlPlanePolicy
from control_plane.audit_ledger import append_event


def load_json(path: str) -> dict:
    return json.loads(Path(path).read_text(encoding="utf-8"))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--registry", default="registry/repositories.json")
    parser.add_argument("--envelope", required=True)
    parser.add_argument("--ledger", default="artifacts/control-plane-audit.jsonl")
    args = parser.parse_args()

    try:
        registry = load_json(args.registry)
        envelope = load_json(args.envelope)
        policy = ControlPlanePolicy(registry)
        decision = policy.evaluate(envelope)
        event = append_event(args.ledger, {
            "request_id": envelope.get("request_id"),
            "actor": envelope.get("actor"),
            "target_repository": envelope.get("target_repository"),
            "task_type": envelope.get("task_type"),
            "scope": envelope.get("scope", []),
            "approval_level": envelope.get("approval_level"),
            "idempotency_key": envelope.get("idempotency_key"),
            "policy": decision.to_dict(),
            "repository_write_performed": False,
            "external_action_performed": False,
        })
        print(json.dumps({"event": event, "policy": decision.to_dict()}, ensure_ascii=False, indent=2))
        return 0 if decision.decision != "REJECTED" else 2
    except (OSError, json.JSONDecodeError, KeyError, TypeError) as exc:
        print(json.dumps({"decision": "REJECTED", "reasons": [str(exc)]}, ensure_ascii=False, indent=2))
        return 2


if __name__ == "__main__":
    sys.exit(main())
