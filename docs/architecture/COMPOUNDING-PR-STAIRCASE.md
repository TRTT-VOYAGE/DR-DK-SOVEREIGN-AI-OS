# Compounding PR Staircase — Draft Design

![Compounding PR Staircase](COMPOUNDING-PR-STAIRCASE.svg)

## Doubling sequence

**1 → 2 → 4 → 8 → 16 → 32**

This is a batching and sequencing model. Each number means a proposed cohort size only after the previous cohort has passed its evidence gates. It is not a claim that those PRs or repositories already exist, are connected, or have passed tests.

## Start-from-zero loop at every activation

1. Re-read the Mother control record, current task pool, event-chain tail, active Draft PRs and exact-head checks.
2. Reconcile the current repository inventory by stable repository ID and canonical full name.
3. Recheck visibility, archived/fork status, default branch, permissions, repository instructions and workflow side effects.
4. Run the First-Step Gate; mark unknown facts **NOT VERIFIED** and unsafe work **BLOCKED**.
5. Make one bounded repository-specific change in a Draft PR, with Mother and direct-parent lineage.
6. Read back the PR, changed files, head SHA, tests and both lineage directions.
7. Update the evidence ledger; count a repository as onboarded only when all required gates pass.

## Rating rule

- **10/10** only when every required check for the defined scope passes on the exact head SHA.
- **0/10** if any required check fails, is skipped, or is not tested.
- Show PASS, FAIL, SKIPPED and NOT TESTED separately; never convert missing evidence into a pass.

## Authority boundary

Draft-only work is permitted within the existing authorization. No merge, ready-for-review transition, auto-merge, deployment, live publication, production write or hidden background execution is performed. Merge remains Owner-only.

## Scope truth

The 438-repository target is not treated as verified inventory merely because it was stated. The current Mother snapshot records 436 public identities (104 non-forks + 332 fork candidates), while the 386 target discrepancy and historical privacy audit remain unresolved. Reconcile the exact 438 target against stable GitHub repository IDs before claiming 100% coverage.

**Status: DESIGN DRAFT — DIAGRAM SOURCE CHECK ONLY; runtime loop and fleet-wide coverage NOT TESTED.**
