# 2026-12-08 — Receiver rollout enrollment gate parity

## Finding
The fleet dispatcher enforced registry enrollment and per-repository review gates, but the separate receiver-installation rollout script only filtered by owner, fork status, archive status, and admin permission. Selecting ALL_OWNED_FORKS could therefore open receiver-installation PRs for forks that were not enrolled or review-cleared.

## Change
- Moved the shared enrollment validator into scripts/rollout_worker_receivers.py.
- Applied the same validator before any receiver-installation PR is created.
- Required explicit enrolled status, runtime_enabled=true, health_audit_pr allowlisting, and passed origin/licence, permissions, security, and capability-contract reviews.
- Required complete inventory and exact registry-to-target matching for ALL_OWNED_FORKS rollout.
- Updated the dispatcher to import the shared validator rather than maintain a duplicate implementation.
- Added regression coverage proving both entrypoints share the same gate and that an unenrolled receiver target is blocked.

## Safety
- No workflow was dispatched and no fork receiver installation was attempted.
- No fork repository, default branch, secret, production setting, deployment, or publishing target was modified.
- The current registry leaves all 251 forks un-enrolled/runtime-disabled, so canary and fleet rollout remain blocked until explicit evidence is recorded.

## Verification
- Source and tests were read from the GitHub default branch before editing.
- GitHub Actions validation is pending on this PR branch.
- Local test execution: NOT TESTED in this connector-only session.
