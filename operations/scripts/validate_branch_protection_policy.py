"""Validate the proposed main-branch protection policy without changing GitHub settings."""
from __future__ import annotations

import json
from pathlib import Path

POLICY_PATH = Path("governance/config/branch-protection/main.json")
EXPECTED_CONTEXTS = {
    "Independent code review",
    "Truth, Rules & Syntax Verification",
}


def load_policy(path: Path = POLICY_PATH) -> dict:
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


def validate_policy(policy: dict) -> list[str]:
    errors: list[str] = []
    if policy.get("policy_version") != 1:
        errors.append("policy_version must be 1")
    if policy.get("repository") != "TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS":
        errors.append("repository identity does not match the governed repository")
    if policy.get("target_branch") != "main":
        errors.append("target_branch must be main")
    if policy.get("status") != "PROPOSED_NOT_APPLIED":
        errors.append("policy must remain explicitly unapplied")

    evidence = policy.get("evidence_snapshot", {})
    if evidence.get("branch_protected") is not False:
        errors.append("evidence must record that main is currently unprotected")
    if evidence.get("required_status_checks_enforcement") != "off":
        errors.append("evidence must record required status-check enforcement as off")
    if evidence.get("required_status_check_contexts") != []:
        errors.append("evidence must record the currently empty required-check list")

    checks = policy.get("required_status_checks", {})
    contexts = checks.get("contexts", [])
    if checks.get("strict") is not True:
        errors.append("strict status checks must be enabled in the proposal")
    if len(contexts) != len(set(contexts)):
        errors.append("required status-check contexts must be unique")
    if set(contexts) != EXPECTED_CONTEXTS:
        errors.append("required status-check contexts do not match the audited PR-wide jobs")

    context_evidence = policy.get("required_status_checks", {}).get("context_evidence", [])
    evidence_contexts = {item.get("context") for item in context_evidence}
    if evidence_contexts != EXPECTED_CONTEXTS:
        errors.append("each required context must have workflow/job evidence")
    for item in context_evidence:
        if item.get("trigger") != "pull_request":
            errors.append(f"{item.get('context')} must run on pull_request")
        if not item.get("workflow") or not item.get("job_display_name"):
            errors.append("workflow path and exact job display name are required")

    reviews = policy.get("required_pull_request_reviews", {})
    if reviews.get("required_approving_review_count") != 0:
        errors.append("solo-owner policy must not require an unavailable second approver")
    if reviews.get("dismiss_stale_reviews") is not True:
        errors.append("stale approvals must be dismissed")
    if reviews.get("require_code_owner_reviews") is not False:
        errors.append("CODEOWNERS review requirement must remain off until a verified reviewer roster exists")

    if policy.get("enforce_admins") is not True:
        errors.append("admin enforcement must be enabled in the proposal")
    if policy.get("required_conversation_resolution") is not True:
        errors.append("conversation resolution must be required")
    if policy.get("allow_force_pushes") is not False:
        errors.append("force pushes must be disabled")
    if policy.get("allow_deletions") is not False:
        errors.append("branch deletion must be disabled")
    if policy.get("bypass_actors") != []:
        errors.append("bypass actor list must be empty")
    if policy.get("safety", {}).get("settings_changed_by_this_change") is not False:
        errors.append("this change must not claim to apply repository settings")
    return errors


def main() -> int:
    errors = validate_policy(load_policy())
    if errors:
        for error in errors:
            print(f"FAIL: {error}")
        return 1
    print("PASS: proposed main branch protection policy is internally consistent")
    print("NOT APPLIED: GitHub repository settings were not changed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
