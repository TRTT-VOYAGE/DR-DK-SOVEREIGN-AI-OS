#!/usr/bin/env python3
"""Read-only dispatcher: maps one selected trigger to its unique task and emits an audit receipt.
This does not mutate repositories, wake ChatGPT, merge, or deploy.
"""
from __future__ import annotations
import argparse
import json
import os
from datetime import datetime, timezone

TASKS = {
    "TRIGGER-001": "Charter and authority review",
    "TRIGGER-002": "GitHub-only scope validation",
    "TRIGGER-003": "Canonical repository identity check",
    "TRIGGER-004": "Repository provenance classification",
    "TRIGGER-005": "Inventory schema validation",
    "TRIGGER-006": "Repository enrollment lifecycle review",
    "TRIGGER-007": "Capability contract validation",
    "TRIGGER-008": "Task and path permission review",
    "TRIGGER-009": "Risk-tier classification",
    "TRIGGER-010": "Job state-machine validation",
    "TRIGGER-011": "Append-only audit schema review",
    "TRIGGER-012": "Memory hierarchy validation",
    "TRIGGER-013": "Command envelope and idempotency check",
    "TRIGGER-014": "Read-only command router audit",
    "TRIGGER-015": "Feature-branch and PR policy check",
    "TRIGGER-016": "Evidence vocabulary validation",
    "TRIGGER-017": "Threat model and acceptance criteria review",
    "TRIGGER-018": "Engine interface inventory",
    "TRIGGER-019": "Ownership, provenance and licence review",
    "TRIGGER-020": "Capability manifest validation",
    "TRIGGER-021": "Versioned input/output contract check",
    "TRIGGER-022": "Least-privilege permission review",
    "TRIGGER-023": "Read-only metadata adapter check",
    "TRIGGER-024": "Read-only repository tree adapter check",
    "TRIGGER-025": "Diff adapter validation",
    "TRIGGER-026": "Branch and PR adapter validation",
    "TRIGGER-027": "Disabled-by-default dispatch adapter check",
    "TRIGGER-028": "Timeout, retry and rate-limit policy review",
    "TRIGGER-029": "Safe error taxonomy validation",
    "TRIGGER-030": "Feature-branch contract check",
    "TRIGGER-031": "PR and reviewer routing review",
    "TRIGGER-032": "Engine conformance test",
    "TRIGGER-033": "Single-engine pilot gate review",
    "TRIGGER-034": "Storefront boundary review",
    "TRIGGER-035": "Theme and reference register audit",
    "TRIGGER-036": "Source and asset manifest validation",
    "TRIGGER-037": "Responsive and accessibility specification check",
    "TRIGGER-038": "Navigation and search contract review",
    "TRIGGER-039": "Article and product schema validation",
    "TRIGGER-040": "Citation metadata audit",
    "TRIGGER-041": "Image provenance, licence and alt-text audit",
    "TRIGGER-042": "SEO and canonical rules review",
    "TRIGGER-043": "Structured-data validation",
    "TRIGGER-044": "Preview validation",
    "TRIGGER-045": "Backup and restore contract review",
    "TRIGGER-046": "Draft-only publishing boundary check",
    "TRIGGER-047": "Live-theme approval gate review",
    "TRIGGER-048": "Storefront acceptance criteria validation",
    "TRIGGER-049": "Product brief intake",
    "TRIGGER-050": "Product category and audience validation",
    "TRIGGER-051": "Research evidence register audit",
    "TRIGGER-052": "Feasibility and free-tier assessment",
    "TRIGGER-053": "Risk and data-sensitivity assessment",
    "TRIGGER-054": "Brief-to-plan validation",
    "TRIGGER-055": "Web starter specification check",
    "TRIGGER-056": "Mobile starter specification check",
    "TRIGGER-057": "SaaS starter specification check",
    "TRIGGER-058": "Provenance and licence manifest review",
    "TRIGGER-059": "Isolated workspace policy check",
    "TRIGGER-060": "Generation boundary validation",
    "TRIGGER-061": "Dependency pinning and SBOM review",
    "TRIGGER-062": "Static-analysis policy check",
    "TRIGGER-063": "Unit and contract test inventory",
    "TRIGGER-064": "Integration and end-to-end test inventory",
    "TRIGGER-065": "Accessibility, performance and mobile QA plan",
    "TRIGGER-066": "Artifact checksum and release-note validation",
    "TRIGGER-067": "Preview-only release gate review",
    "TRIGGER-068": "Catalogue metadata audit",
    "TRIGGER-069": "Pricing evidence review",
    "TRIGGER-070": "Free-tier quota validation",
    "TRIGGER-071": "Monetization readiness assessment",
    "TRIGGER-072": "Support and onboarding review",
    "TRIGGER-073": "Privacy-minimized analytics review",
    "TRIGGER-074": "Draft-first packaging check",
    "TRIGGER-075": "Blogger draft idempotency review",
    "TRIGGER-076": "Post ID and status verification design",
    "TRIGGER-077": "Live-publish approval gate review",
    "TRIGGER-078": "Telegram payload linkage review",
    "TRIGGER-079": "Duplicate prevention and delivery-proof review",
    "TRIGGER-080": "Channel allowlist validation",
    "TRIGGER-081": "Rollback and correction policy review",
    "TRIGGER-082": "Legal and privacy review gate",
    "TRIGGER-083": "Distribution exit gate review",
    "TRIGGER-084": "Portfolio dashboard data audit",
    "TRIGGER-100": "Repository health-check review",
    "TRIGGER-085": "Incident taxonomy validation",
    "TRIGGER-086": "Audit reconciliation",
    "TRIGGER-087": "Backup contract validation",
    "TRIGGER-088": "Commit parity verification design",
    "TRIGGER-089": "Restore drill readiness review",
    "TRIGGER-090": "Release versioning policy review",
    "TRIGGER-091": "Lifecycle and deprecation review",
    "TRIGGER-092": "Rollback plan validation",
    "TRIGGER-093": "Disaster recovery readiness review",
    "TRIGGER-094": "Security and dependency review",
    "TRIGGER-095": "Permission recertification review",
    "TRIGGER-096": "Owner approval queue audit",
    "TRIGGER-097": "Service-level objective measurement review",
    "TRIGGER-098": "Governed end-to-end pilot readiness",
    "TRIGGER-099": "Release checklist, evidence and backlog review",
}

def build_receipt(trigger_id: str, repository: str, requester: str, run_id: str) -> dict:
    if trigger_id not in TASKS:
        raise ValueError(f'Unknown trigger: {trigger_id}')
    if not repository or '/' not in repository:
        raise ValueError('A valid owner/repository value is required')
    if not requester:
        raise ValueError('Requester identity is required')
    return {
        'trigger_id': trigger_id, 'task': TASKS[trigger_id],
        'requester': requester, 'timestamp_utc': datetime.now(timezone.utc).isoformat(),
        'repository': repository, 'run_id': run_id or 'local-test',
        'result': 'ROUTED',
        'execution_boundary': 'Task definition routed and receipt generated. This workflow does not execute the task, modify repositories, wake ChatGPT, merge, or deploy.',
        'evidence': f'GitHub Actions run ID: {run_id or ' + chr(34) + 'local-test' + chr(34) + '}',
    }

def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument('--list', action='store_true')
    parser.add_argument('--trigger')
    parser.add_argument('--repository', default=os.getenv('GITHUB_REPOSITORY', 'local/test'))
    parser.add_argument('--requester', default=os.getenv('GITHUB_ACTOR', 'local-test'))
    parser.add_argument('--run-id', default=os.getenv('GITHUB_RUN_ID', 'local-test'))
    args = parser.parse_args()
    if args.list:
        print(json.dumps({key: {'task': value} for key, value in TASKS.items()}, indent=2))
        return 0
    if not args.trigger:
        parser.error('--trigger is required unless --list is used')
    try:
        receipt = build_receipt(args.trigger, args.repository, args.requester, args.run_id)
    except ValueError as exc:
        parser.error(str(exc))
    print(json.dumps(receipt, indent=2))
    return 0

if __name__ == '__main__':
    raise SystemExit(main())