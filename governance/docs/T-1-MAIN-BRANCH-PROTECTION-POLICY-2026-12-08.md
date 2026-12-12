# T-1 — Main Branch Protection Audit and Policy Proposal

**Date:** 2026-12-08  
**Repository:** TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS  
**Target:** `main`  
**Status:** Proposal only — GitHub settings have NOT been changed.

## Live audit evidence

- Repository owner: `TRTT-VOYAGE`; repository is public and not archived.
- Default branch: `main`.
- Audited main commit: `75d76887df81d4a6735a3070038bd1adf7b9b0bd`.
- Branch metadata reports `protected=false`.
- Branch metadata reports required status-check enforcement `off`, with no required contexts.
- Repository rulesets endpoint returned an empty list.
- The detailed branch-protection endpoint returned HTTP 403, `Resource not accessible by integration`; therefore individual protection sub-settings could not be read.
- The audited commit had 11 check runs: 10 successful and one skipped optional `public-live-metadata-probe`; the legacy commit-status endpoint returned no status contexts.
- PR #513 is present in the current main commit history. The current main commit message identifies the T-0 PR merge; this audit does not attribute who performed that merge.

## Proposed policy

The machine-readable proposal is `config/branch-protection/main.json`. It recommends:

1. Require strict up-to-date status checks:
   - `Independent code review` from `.github/workflows/independent-code-review-gate.yml`.
   - `Truth, Rules & Syntax Verification` from `.github/workflows/green-merger.yml`.
2. Enforce rules for administrators.
3. Require conversation resolution.
4. Disable force pushes and branch deletion.
5. Keep bypass actors empty.
6. Do not require a second approving reviewer in the initial solo-owner operating mode. The independent-review workflow reports the lack of independent approval honestly; it does not fabricate an approval.

The two check contexts are derived from exact job display names in workflows configured for pull-request events. The PR created by this change must be used to verify that GitHub reports these exact check-run names before an owner applies the proposal. If the names differ, update the proposal before enabling enforcement.

## Safety boundary

This PR does not call GitHub branch-protection write endpoints, create or update repository rulesets, change repository settings, enable auto-merge, merge PRs, or deploy anything. The policy remains `PROPOSED_NOT_APPLIED`. Owner review and a separate explicit settings action are required.

## Validation

- `scripts/validate_branch_protection_policy.py` validates the proposed policy's shape and safety invariants.
- `tests/test_branch_protection_policy.py` includes positive and negative tests for missing checks, non-strict checks, bypass actors, false application claims, and invalid event evidence.
- `.github/workflows/branch-protection-policy-validation.yml` runs the validator and tests on matching pull requests and main pushes.
- GitHub Actions results for the PR are the authoritative remote test evidence. Local execution is not claimed unless separately recorded.

## Owner action

After reviewing this PR and confirming its check names, the owner can apply the proposed settings in GitHub repository Settings. Then re-read `/branches/main` and the protection endpoint/rulesets to verify enforcement. Until that read-back passes, main remains unprotected.
