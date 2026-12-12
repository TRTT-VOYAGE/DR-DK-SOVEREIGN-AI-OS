# Marketplace source-code intake manifest

**Snapshot date:** 2026-12-12  
**Full verification:** [bKash + WP ERP source snapshot verification](../../../../docs/BKASH-WP-ERP-SOURCE-SNAPSHOT-VERIFICATION-2026-12-12.md)

## Imported source snapshots

The AI-OS `main` branch contains **2,140 eligible source files across bKash and all seven WP ERP repositories**. Every eligible source path and Git blob SHA was compared against its pinned upstream commit; result: **2,140/2,140 exact matches, 0 missing, 0 different**.

| Source | Pinned source commit | Destination | Files | License/provenance note |
|---|---|---|---:|---|
| [bKash SDK](https://github.com/TRTT-VOYAGE/bkash) | `f534abfc8d2762e6294e77b09817f331e1df8e46` | `integrations/payment-adapters/bkash-upstream-snapshot/` | 41 | MIT; original LICENSE and notices retained |
| [WP ERP](https://github.com/TRTT-VOYAGE/wp-erp) | `71cf5c206c1beaf15014ffd13eb8f4b0464f4e2c` | `wp-erp/` | 1,951 | Plugin header declares GPL2; three local env files excluded |
| [PDF Invoice](https://github.com/TRTT-VOYAGE/erp-pdf-invoice) | `7378df515daf934a8249664a50e1da9ed8f9c3ba` | `erp-pdf-invoice/` | 80 | Plugin header/readme declare GPLv2 or later; review bundled font notices |
| [ERP API](https://github.com/TRTT-VOYAGE/erp-api) | `d86b3fd4f62d66dbee087a653a6e73b912e0c7c4` | `erp-api/` | 47 | Upstream LICENSE retained; GPL-2.0 |
| [ERP Utils](https://github.com/TRTT-VOYAGE/erp-utils) | `47574d25569439865d21d59fbe2e18fc70a6a41d` | `erp-utils/` | 6 | Upstream LICENSE retained; GPL-2.0 |
| [Employee Switching](https://github.com/TRTT-VOYAGE/employee-switching) | `ed515b7988bf30ff059ecdb7c778432632a9a0e0` | `employee-switching/` | 4 | Upstream LICENSE retained; GPL-2.0 |
| [Seeder](https://github.com/TRTT-VOYAGE/seeder) | `005458284a3460077b4793ebcd8f11647237d310` | `wp-erp-seeder/` | 9 | Plugin headers declare GPL2; no upstream root LICENSE |
| [ERP Cleaner](https://github.com/TRTT-VOYAGE/erp-cleaner) | `e461db1cc360485eb88429a6a04c923b13bd9ce0` | `erp-cleaner/` | 2 | Plugin header declares GPL2; no upstream root LICENSE |

The seven WP ERP snapshots are under `marketplace/2027-launch/TRTT-BUSINESS-OS/sources-code/`. The bKash snapshot remains in the separate payment-adapter integration path. Existing submodule pointers are supplementary references; the source snapshots listed above are actual files in the AI-OS tree.

## WP ERP local environment exclusions

The upstream WP ERP tree contains 1,954 blobs. These three files are deliberately excluded because they contain local environment/database/admin credential-shaped values:

- `.env`
- `.env.example`
- `tests/pw/.env.example`

The other 1,951 source files are present with exact upstream blob SHAs. The source repository and its history were not modified; this snapshot does not prove that the upstream history is secret-free.

## Operational safety

- Seeder includes seed/truncate behavior; never run it against production data.
- ERP Cleaner is destructive and must not be activated against a live installation.
- Preserve upstream author attribution, copyright, licenses and third-party notices. Review bundled fonts/assets and WP ERP Pro boundaries before redistribution or commercial packaging.
- Source snapshots are for inspection and further review. No plugin has been installed or activated.
- PHP lint, Composer validation/install, dependency/security scans, WordPress integration tests, API tests and runtime tests: **NOT TESTED**.
- bKash live payment integration and production readiness: **NOT VERIFIED**.
