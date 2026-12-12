#!/usr/bin/env python3
"""Read-only contract router for the owner's canonical 100 DR-DK triggers."""
from __future__ import annotations
import argparse, json, re
from datetime import datetime, timezone

TRIGGER_NAMES = [
    "MASTER-WAKE",
    "OWNER-COMMAND",
    "COMMAND-ROUTER",
    "TASK-QUEUE",
    "TASK-PRIORITY",
    "TASK-SCHEDULER",
    "APPROVAL-CHECK",
    "STATUS-REPORT",
    "PAUSE-ALL",
    "RESUME-ALL",
    "REPOSITORY-INVENTORY",
    "OWNERSHIP-AUDIT",
    "BRANCH-AUDIT",
    "FILE-STRUCTURE-AUDIT",
    "ISSUE-AUDIT",
    "PR-AUDIT",
    "COMMIT-AUDIT",
    "RELEASE-AUDIT",
    "DEPENDENCY-INVENTORY",
    "DUPLICATE-DETECTION",
    "AI-BRAIN",
    "CONTEXT-ENGINE",
    "MEMORY-UPDATE",
    "RULE-VALIDATION",
    "POLICY-ENGINE",
    "KNOWLEDGE-INDEX",
    "DECISION-REGISTER",
    "ACTION-HISTORY",
    "LEARNING-REVIEW",
    "IMMUTABLE-AUDIT",
    "MASTER-BUILDER",
    "SYSTEM-ARCHITECT",
    "FRONTEND-BUILDER",
    "BACKEND-BUILDER",
    "PYTHON-ENGINE",
    "JAVASCRIPT-ENGINE",
    "HTML-ENGINE",
    "API-INTEGRATION",
    "DATABASE-ENGINE",
    "DOCUMENTATION-BUILDER",
    "MASTER-TESTER",
    "UNIT-TEST",
    "INTEGRATION-TEST",
    "REGRESSION-TEST",
    "SYNTAX-CHECK",
    "BUILD-VALIDATION",
    "ACCESSIBILITY-TEST",
    "PERFORMANCE-TEST",
    "COMPATIBILITY-TEST",
    "ACCEPTANCE-TEST",
    "MASTER-REPAIR",
    "ERROR-DIAGNOSIS",
    "ROOT-CAUSE-ANALYSIS",
    "AUTOMATED-PATCH",
    "MERGE-CONFLICT-REPAIR",
    "REVERT-LOOP-GUARD",
    "WORKFLOW-LOOP-GUARD",
    "SAFE-ROLLBACK",
    "RECOVERY-CHECK",
    "REPAIR-VERIFICATION",
    "MASTER-SECURITY",
    "PERMISSION-AUDIT",
    "SECRET-SCAN",
    "DEPENDENCY-SECURITY",
    "BRANCH-PROTECTION",
    "POLICY-COMPLIANCE",
    "DATA-PRIVACY",
    "SUPPLY-CHAIN-AUDIT",
    "COMPLIANCE-CHECK",
    "RISK-ASSESSMENT",
    "MASTER-CONNECTOR",
    "WEBHOOK-LISTENER",
    "EVENT-DISPATCHER",
    "GITHUB-ACTIONS",
    "CROSS-REPOSITORY",
    "EVENT-ROUTER",
    "REPOSITORY-SYNC",
    "NOTIFICATION-ENGINE",
    "SCHEDULED-AUTOMATION",
    "AUTOMATION-AUDIT",
    "MASTER-RELEASE",
    "CHANGELOG-GENERATOR",
    "VERSION-CONTROL",
    "PACKAGE-VALIDATOR",
    "DEPLOYMENT-CHECK",
    "ENVIRONMENT-CHECK",
    "DATABASE-MIGRATION",
    "SYSTEM-HEALTH",
    "LIVE-MONITOR",
    "INCIDENT-RESPONSE",
    "MASTER-OBSERVER",
    "CONTROL-DASHBOARD",
    "METRICS-COLLECTOR",
    "AUTOMATED-REPORT",
    "ALERT-MANAGER",
    "TREND-ANALYSIS",
    "BOT-AUDIT",
    "COST-MONITOR",
    "CAPABILITY-AUDIT",
    "ROADMAP-OPTIMIZER"
]

def trigger_id(index: int) -> str:
    return f"DK-TRIGGER-{index:03d}-{TRIGGER_NAMES[index - 1]}"

TASKS = {
    trigger_id(i): {
        "trigger_number": i, "task_name": TRIGGER_NAMES[i - 1],
        "operation": f"Validate and route the {TRIGGER_NAMES[i - 1]} task contract; produce an auditable receipt without mutating resources.",
        "input": ["trigger_id", "repository", "requester", "run_id"],
        "output": ["trigger_id", "task_name", "requester", "timestamp_utc", "repository", "run_id", "result", "evidence"],
        "permission": "contents:read",
        "test": "exact ID/name parity; required input validation; receipt schema and no-write boundary",
        "execution_mode": "read-only-contract",
    } for i in range(1, 101)
}

def build_receipt(selected: str, repository: str, requester: str, run_id: str) -> dict:
    if selected not in TASKS: raise ValueError(f"Unknown trigger: {selected}")
    if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", repository or ""):
        raise ValueError("Repository must be owner/name")
    if not requester or not requester.strip(): raise ValueError("Requester identity is required")
    if not run_id or not run_id.strip(): raise ValueError("GitHub Actions run ID is required")
    spec = TASKS[selected]
    return {
        "trigger_id": selected, "task_name": spec["task_name"], "operation": spec["operation"],
        "requester": requester, "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "repository": repository, "run_id": run_id, "result": "ROUTED_NOT_EXECUTED",
        "execution_mode": spec["execution_mode"], "input_contract": spec["input"],
        "output_contract": spec["output"], "permission": spec["permission"],
        "test_contract": spec["test"],
        "evidence": f"GitHub Actions run {run_id}; read-only receipt generated.",
        "boundary": "Task contract routed only; domain task NOT EXECUTED. No repository writes, cross-repository actions, merge, deployment, publishing, or ChatGPT wake-up occurred.",
    }

def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--list", action="store_true")
    parser.add_argument("--trigger")
    parser.add_argument("--repository")
    parser.add_argument("--requester")
    parser.add_argument("--run-id")
    args = parser.parse_args()
    if args.list:
        print(json.dumps(TASKS, indent=2)); return 0
    if not all([args.trigger, args.repository, args.requester, args.run_id]):
        parser.error("--trigger, --repository, --requester and --run-id are required")
    try: receipt = build_receipt(args.trigger, args.repository, args.requester, args.run_id)
    except ValueError as exc: parser.error(str(exc))
    print(json.dumps(receipt, indent=2)); return 0

if __name__ == "__main__":
    raise SystemExit(main())
