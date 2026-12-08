# 2026-12-08 — Fail-closed fleet dispatch enrollment gate

## Scope
Repository: TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS
Base commit: f8918c91e9f02c9c1206888acccac2979c3f54d8
Branch: feat/fleet-dispatch-enrollment-gate-20261208

## Evidence-based finding
The live dispatcher supported ALL_OWNED_FORKS by default and selected admin-accessible active forks from GitHub metadata. The repository registry currently declares inventory_complete=false and its fork records are discovered_not_enrolled, with inspect/dry_run operations only. The previous dispatcher did not require registry enrollment, licence/provenance review, permissions review, security review, or a capability contract before sending repository_dispatch events.

## Changes
- Added a fail-closed registry enrollment gate to scripts/dispatch_owned_forks.py.
- A single-repository dispatch now requires an explicit fork record, integration_status=enrolled, runtime_enabled=true, health_audit_pr in allowed_operations, and passed origin/licence, permissions, security, and capability-contract reviews.
- Fleet-wide dispatch additionally requires inventory_complete=true, inventory_count to match the complete registry record count, and the selected fork set to exactly match the registered fork set.
- Added six unit tests for approved canary eligibility and blocked enrollment/fleet conditions.
- Changed both fleet command and receiver-rollout workflow defaults from ALL_OWNED_FORKS to SINGLE_REPO.

## Safety and limitations
- This is a control-plane guard; it does not dispatch any event or modify any fork repository.
- Current registry state intentionally blocks both opencv canary dispatch and fleet-wide dispatch until owner-reviewed enrollment evidence is recorded.
- No application source update, deployment, publishing, merge, or secret operation was performed.
- GitHub Actions results are pending at PR creation; local tests were NOT TESTED in this connector-only session.

## Next gate
Complete and record the per-fork provenance/licence, permissions, security, and capability review for one selected canary. Only then enable a one-repository health-audit PR. Expand to the full fleet only after complete inventory and canary evidence pass.
