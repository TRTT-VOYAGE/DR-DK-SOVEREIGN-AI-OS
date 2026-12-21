# TRTT BUSINESS OS — Submodule Web Map

## Purpose

Record the repository edges declared by the CORE repository's `.gitmodules` file. This is a source-controlled dependency map, not a claim that the child repositories are deployed, healthy, or exchanging live data.

## Parent

- Parent repository: `TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE`
- Declaration source: `.gitmodules`
- Relationship type: Git submodule reference
- Operational status: source declaration present; checkout, build, API connectivity, and runtime behavior are not established by this map.

## Declared child nodes

| Node | Repository | Submodule path | Edge type |
|---|---|---|---|
| WP ERP | `TRTT-VOYAGE/wp-erp` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources/wp-erp` | Git submodule |
| ERP PDF Invoice | `TRTT-VOYAGE/erp-pdf-invoice` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources/erp-pdf-invoice` | Git submodule |
| Seeder | `TRTT-VOYAGE/seeder` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources/seeder` | Git submodule |
| ERP Cleaner | `TRTT-VOYAGE/erp-cleaner` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources/erp-cleaner` | Git submodule |
| ERP API | `TRTT-VOYAGE/erp-api` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources/erp-api` | Git submodule |
| Employee Switching | `TRTT-VOYAGE/employee-switching` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources/employee-switching` | Git submodule |
| ERP Utils | `TRTT-VOYAGE/erp-utils` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources/erp-utils` | Git submodule |


## Child identity pull requests

The following additive documentation PRs create navigable child identity nodes. They are open proposals, not merged state:

| Child repository | Identity PR | State at map update |
|---|---|---|
| `TRTT-VOYAGE/wp-erp` | [#1](https://github.com/TRTT-VOYAGE/wp-erp/pull/1) | OPEN, UNMERGED |
| `TRTT-VOYAGE/erp-pdf-invoice` | [#1](https://github.com/TRTT-VOYAGE/erp-pdf-invoice/pull/1) | OPEN, UNMERGED |
| `TRTT-VOYAGE/seeder` | [#2](https://github.com/TRTT-VOYAGE/seeder/pull/2) | OPEN, UNMERGED |
| `TRTT-VOYAGE/erp-cleaner` | [#2](https://github.com/TRTT-VOYAGE/erp-cleaner/pull/2) | OPEN, UNMERGED |
| `TRTT-VOYAGE/erp-api` | [#1](https://github.com/TRTT-VOYAGE/erp-api/pull/1) | OPEN, UNMERGED |
| `TRTT-VOYAGE/employee-switching` | [#1](https://github.com/TRTT-VOYAGE/employee-switching/pull/1) | OPEN, UNMERGED |
| `TRTT-VOYAGE/erp-utils` | [#1](https://github.com/TRTT-VOYAGE/erp-utils/pull/1) | OPEN, UNMERGED |

## Spider Web representation

```mermaid
flowchart TD
  CORE[TRTT-LOOP-BOSS-CORE]
  CORE --> WP[wp-erp]
  CORE --> INV[erp-pdf-invoice]
  CORE --> SEED[seeder]
  CORE --> CLEAN[erp-cleaner]
  CORE --> API[erp-api]
  CORE --> EMP[employee-switching]
  CORE --> UTIL[erp-utils]
```

## Boundaries

- These edges prove only that the parent repository declares the child repositories as Git submodules.
- They do not prove that the submodules are initialized in a working checkout.
- They do not prove application-level imports, API calls, shared databases, message queues, or production deployment.
- No child repository was modified by this documentation change.
- No submodule URL, pointer, or revision was changed.
- No credentials, secrets, or runtime settings were accessed or changed.

## Next expansion path

1. Inspect each child repository's default-branch source tree and project manifest.
2. Identify concrete package/import/API contracts where present.
3. Add directional application edges only when source references support them.
4. Keep unknown edges marked `NOT VERIFIED`; do not infer runtime integration from repository naming.
5. Keep deployment and runtime activation separate from documentation discovery.

## Ownership

ABU TAHER — Human Owner  
DIAMOND KING ASSISTANT — Documentation and engineering assistant

Truth first. Build the web; do not overstate what an edge proves.
