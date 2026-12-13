"""Validate the pending, public-only read-only metadata API proposal."""
from __future__ import annotations

import json
from pathlib import Path

PROPOSAL = Path(__file__).resolve().parents[2] / "governance" / "proposals" / "read-only-github-metadata-api.json"
REPOSITORY = "TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-"
REPOSITORY_ID = 1471727658
DENIED_METHODS = {"POST", "PUT", "PATCH", "DELETE"}
DENIED_FAMILIES = {
    "contents", "git/blobs", "git/trees", "issues", "pulls",
    "actions", "secrets", "dispatches", "releases", "workflows",
}


def validate(proposal: dict) -> list[str]:
    errors: list[str] = []
    required = {
        "proposal_id", "system", "project_code", "status", "runtime_enabled",
        "enrollment_status", "pilot_repository", "pilot_repository_id",
        "baseline_contract_id", "baseline_contract_commit",
        "baseline_contract_blob_sha", "phase_one_authentication",
        "required_github_app_permissions", "allowed_methods", "allowed_endpoints",
        "endpoint_authentication_constraints", "repository_allowlist",
        "metadata_fields_allowlist", "denied_methods", "denied_endpoint_families",
        "private_repository_extension", "owner_approval_required_for",
        "security_invariants",
    }
    if set(proposal) != required:
        errors.append("proposal keys must match the strict allowlist")
    if proposal.get("proposal_id") != "DRDK-API-001":
        errors.append("unexpected proposal id")
    if proposal.get("status") != "pending_owner_review":
        errors.append("proposal must remain pending owner review")
    if proposal.get("runtime_enabled") is not False:
        errors.append("runtime must remain disabled")
    if proposal.get("enrollment_status") != "not_enrolled":
        errors.append("proposal must remain not enrolled")
    if proposal.get("pilot_repository") != REPOSITORY:
        errors.append("pilot repository identity mismatch")
    if proposal.get("pilot_repository_id") != REPOSITORY_ID:
        errors.append("pilot repository id mismatch")
    if proposal.get("baseline_contract_id") != "DRDK-FPI-002":
        errors.append("baseline contract id mismatch")
    if proposal.get("baseline_contract_commit") != "3711cc077ecd496effe55dbf19d43f63b82ac2fa":
        errors.append("baseline contract commit must be immutable and pinned")
    if proposal.get("baseline_contract_blob_sha") != "00cd67a5b2250b0d7fc5f5d49d565aac74c926f0":
        errors.append("baseline contract blob SHA mismatch")
    if proposal.get("phase_one_authentication") != "unauthenticated_public_metadata_only":
        errors.append("phase one must use public metadata only")
    if proposal.get("required_github_app_permissions") != []:
        errors.append("phase one must not require a GitHub App")
    if proposal.get("allowed_methods") != ["GET"]:
        errors.append("only GET is allowed")
    expected_endpoints = [
        f"GET /repos/{REPOSITORY}",
        f"GET /repos/{REPOSITORY}/branches/main",
    ]
    if proposal.get("allowed_endpoints") != expected_endpoints:
        errors.append("endpoint allowlist must contain only the two exact public pilot GET routes")
    if proposal.get("endpoint_authentication_constraints") != {
        "repository_metadata": "public_only_unauthenticated_in_phase_one",
        "main_branch_metadata": "public_only_unauthenticated_in_phase_one",
        "private_repository_access": "not_authorized_in_this_proposal",
    }:
        errors.append("endpoint authentication constraints mismatch")
    if proposal.get("repository_allowlist") != [{
        "repository": REPOSITORY,
        "repository_id": REPOSITORY_ID,
        "visibility": "public",
        "branch": "main",
    }]:
        errors.append("repository allowlist must contain only the verified public pilot")
    if proposal.get("metadata_fields_allowlist") != {
        "repository": ["id", "full_name", "private", "visibility", "default_branch", "archived"],
        "branch": ["name", "commit.sha"],
    }:
        errors.append("metadata field allowlist mismatch")
    if set(proposal.get("denied_methods", [])) != DENIED_METHODS:
        errors.append("all non-GET methods must be denied")
    if set(proposal.get("denied_endpoint_families", [])) != DENIED_FAMILIES:
        errors.append("denied endpoint families mismatch")
    extension = proposal.get("private_repository_extension", {})
    if extension.get("status") != "out_of_scope_pending_separate_owner_approval":
        errors.append("private repositories must remain out of scope")
    if extension.get("required_permission") != "GitHub App repository permission: Metadata (read-only)":
        errors.append("future private metadata access must require Metadata read-only")
    if extension.get("permitted_endpoint_if_separately_approved") != f"GET /repos/{REPOSITORY}":
        errors.append("future private scope must be limited to repository metadata endpoint")
    if "Contents: read" not in extension.get("excluded_endpoint_reason", ""):
        errors.append("private branch endpoint exclusion must document Contents read requirement")
    if extension.get("installation_repository_selection") != "explicit_allowlist_only":
        errors.append("future installation must be explicitly allowlisted")
    if extension.get("separate_approval_required") is not True:
        errors.append("private repository access requires separate approval")
    if not proposal.get("owner_approval_required_for"):
        errors.append("owner approval gates must be explicit")
    invariants = set(proposal.get("security_invariants", []))
    if len(invariants) < 7 or "The main branch endpoint is never used for private repositories in this proposal" not in invariants:
        errors.append("security invariants must explicitly exclude private branch metadata")
    return errors


def main() -> int:
    proposal = json.loads(PROPOSAL.read_text(encoding="utf-8"))
    errors = validate(proposal)
    if errors:
        for error in errors:
            print(f"FAIL: {error}")
        return 1
    print("PASS: DRDK-API-001 is a disabled, un-enrolled, public-only metadata proposal")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
