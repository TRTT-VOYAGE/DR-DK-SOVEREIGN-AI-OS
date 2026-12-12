# Live nine-repository owner map — 2026-12-05

## Purpose

This registry and validator provide the canonical identity map for the nine repositories used in DR-DK OS-AI progress reporting.

- Machine-readable source: [`registry/nine-repository-owner-map.json`](../registry/nine-repository-owner-map.json)
- Validator: [`scripts/validate_nine_repository_owner_map.py`](../scripts/validate_nine_repository_owner_map.py)
- Tests: [`tests/test_nine_repository_owner_map.py`](../tests/test_nine_repository_owner_map.py)

## Reconciliation

The existing `registry/t33-nine-saas-portfolio.json` is a product-discovery artifact. Its ninth row still contains an unresolved historical alias, and its fifth display alias differs from the current repository name. This change does not rewrite or erase that history. The new owner map records the nine exact live repositories designated for recurring OS-AI reporting, including `TRTT-VOYAGE-ALL-BACK-UP` as repository 9.

All nine repository IDs, owners, default branches, visibility values and archived flags were read from GitHub on 2026-12-05. All are owned by `TRTT-VOYAGE`, use `main` as default branch and are not archived.

## Readiness calculation

The fixed rubric remains:

| Dimension | Weight |
|---|---:|
| Role and governance contract | 10 |
| Executable capability | 25 |
| Automated verification | 20 |
| Cross-repository integration | 25 |
| Live operational proof | 20 |
| **Total** | **100** |

The baseline scores remain 45, 50, 35, 20, 40, 20, 25, 15 and 15 percent. Their unweighted mean is 29.4%. This registry update does not itself increase readiness: it makes the repository set and score calculation reproducible.

## Security exception

GitHub reports `TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT` as **public**. The repository's intended role is restricted continuity/recovery. The registry preserves the observed public value and requires an explicit mismatch flag. No visibility change or content operation was performed. Owner/security review remains required.

## PR #332 status correction

PR [#332](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/pull/332) is now merged. Its merge commit is `98df950eb9b9615e9252cd0c94b87fe60de76677`. The PR-head Actions runs `47510964270`, `47510964299`, and `47510964222` all completed successfully; four additional runs for the same head also completed successfully. The earlier baseline document's statement that the PR remained open is historical and superseded by this dated status correction.

## Boundaries

This owner map is metadata and evidence bookkeeping. It does not enroll repositories for autonomous writes, enable runtime execution, authorize publishing/deployment, alter secrets, or prove a live cross-repository task. Those capabilities remain NOT TESTED until a real, permission-scoped end-to-end test is completed.
