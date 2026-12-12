# Receiver rollout target validation hardening — 2026-12-08

## Finding
The shared receiver-rollout enrollment validator converted target repository names directly to a set. That silently collapsed duplicate target entries. It also relied on the caller's target selector to enforce the owner prefix instead of checking the canonical repository full name at the validator boundary.

## Change
- Reject target names that are not canonical `TRTT-VOYAGE/<repository>` names.
- Reject duplicate target names before set conversion.
- Add regression cases for duplicate and foreign-owner targets.

## Evidence
- Repository: `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`.
- Feature branch: `fix/duplicate-rollout-target-guard-20261208`.
- Pull request: #507 (open at time of this entry).
- Changed files read back from the feature branch:
  - `scripts/rollout_worker_receivers.py`
  - `tests/test_fleet_dispatch_enrollment.py`
- Full two-file PR patch inspected.
- GitHub Actions currently observed: `DR-DK Auto-Pilot` run 48106696380 — PASS.
- Focused Python regression suite: NOT TESTED in this connector-only session.
- No local test run is claimed. No receiver installation, canary dispatch, fork modification, merge, deployment, publication, or secret change was performed.

## Fleet boundary
The 251-fork inventory remains a discovery snapshot, not evidence that all repositories have passed individual source, licence, security, permission, and capability reviews. Fleet rollout remains blocked until each target is explicitly enrolled and runtime-enabled after all required gates pass.
