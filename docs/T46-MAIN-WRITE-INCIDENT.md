# T-46 — Direct-to-main evidence update incident

**Date:** 2026-12-06  
**Repository:** TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS  
**Related implementation PR:** #402 (merged)

## What happened

After PR #402 merged, two final evidence-record updates were mistakenly committed directly to `main`:

- `e70797923ab57c2dd57d77733714abf8e0469345` — append-only T-46 final verification record.
- `2050675d2c70ad927b765b3fa24912b17c0a101e` — dashboard T-46 merged/CI status.

This violated the repository's feature-branch → pull-request workflow.

## Scope and impact

The two commits changed only the T-46 evidence record and dashboard status. They did not modify the authorizer implementation, change secrets/settings, deploy production, or enable tool invocation. The T-46 implementation itself was merged through PR #402. A later check-run audit found 8 of 10 check-runs succeeded, including `python-tests` and `policy-and-negative-tests`; two unrelated governance/trigger checks failed because `tests/test_dk_os_ai_trigger.mjs` still expected 8 implemented triggers while the canonical registry contained 12. The failure was a stale registry-baseline assertion (`12 !== 8`), not a T-46 authorizer test failure. The dashboard's earlier 'all eight workflows SUCCESS' wording was therefore incomplete and is corrected by a follow-up PR.

The direct commits remain in history. No history rewrite, force-push or destructive rollback was attempted.

## Correction

This audit record and the append-only memory incident entry are delivered through a separate feature branch and pull request. Future changes continue through feature branches and PRs only.


## 2026-12-10 — CI evidence reconciliation

- Re-read the check-runs for T-46 implementation merge commit `8f60f0449b3267cab6c7cc8942ce0c7230bd5b34`.
- Result: 8/10 check-runs SUCCESS; `python-tests` and `policy-and-negative-tests` both SUCCESS. The two failures were `Run bounded DR-DK trigger contract task` and `validate-governance-contracts`.
- Both failed on the same stale baseline assertion in `tests/test_dk_os_ai_trigger.mjs`: expected 8 implemented triggers, observed 12 (`12 !== 8`). This is repository-wide registry drift, not a T-46-specific test failure.
- Corrected the dashboard status and this incident record. No T-46 runtime code, permissions, secrets, or execution behavior changed.
