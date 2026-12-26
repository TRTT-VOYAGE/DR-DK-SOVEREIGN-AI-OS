# Fork Inventory Membership Comparison — 2026-12-26

**Comparison ID:** TRTT-FORK-INVENTORY-MEMBERSHIP-COMPARE-2026-12-26  
**Status:** IDENTITY-LEVEL RECONCILIATION REQUIRED  
**Method:** case-insensitive owner/repository full-name join; no source repository was modified.

## Source snapshots

| Source | Snapshot | Records |
|---|---|---:|
| CORE governance/registry/repositories.json | 2026-12-15 | 352 fork:true records |
| TRTT-OPEN-SOURCE-CONTINUATION/data/fork-registry.csv | 2026-12-25 | 332 unique rows |

## Comparison result

| Result | Count |
|---|---:|
| Shared repository names | 263 |
| Only in older 352-row registry | 89 |
| Only in later 332-row CSV | 69 |
| Net row-count difference | 20 |
| Total membership difference | 158 |
| Case-only mismatches | 0 |

The 20-row net difference is not the full change set. The two snapshots have 158 unmatched memberships (89 old-only and 69 later-only). This is a material source-membership drift, not a simple count correction.

## Required next action

Reconcile every unmatched repository by stable GitHub repository ID, current owner/name, fork status, upstream identity, visibility, archive state, licence evidence, and explicit include/exclude reason. Keep unresolved records WAITING / BLOCKED. Do not start new fork-care work until the Owner-visible reconciliation is complete.

## Safety boundary

- This report is read-only evidence; it does not enroll or authorize any repository.
- No upstream repository is targeted.
- No fork source code, licence, copyright or attribution is changed.
- A public registry row or lineage PR is not proof of integration or code-care completion.
- Private repository identities and personal/customer data are excluded.

Full comparison data: [fork-inventory-membership-diff-2026-12-26.json](fork-inventory-membership-diff-2026-12-26.json).

**HUMAN LEADS. AI ASSISTS. GITHUB PROVES. NO CHEATING.**
