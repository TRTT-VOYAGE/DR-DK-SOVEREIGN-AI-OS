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

The two commits changed only the T-46 evidence record and dashboard status. They did not modify the authorizer implementation, change secrets/settings, deploy production, or enable tool invocation. The T-46 implementation itself was merged through PR #402 after all eight PR workflows passed.

The direct commits remain in history. No history rewrite, force-push or destructive rollback was attempted.

## Correction

This audit record and the append-only memory incident entry are delivered through a separate feature branch and pull request. Future changes continue through feature branches and PRs only.
