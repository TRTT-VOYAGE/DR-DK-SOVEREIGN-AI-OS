# Vendor Source Migration Record

Snapshot date: 2026-12-12  
Destination: TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/marketplace/2027-launch/TRTT-BUSINESS-OS/vendor/  
Method: ordinary Git files, pinned source commits; no submodule-only entry is counted as a source copy.

| Source repository | Branch | Pinned commit | Upstream source files | Preserved files | License evidence |
|---|---|---|---:|---:|---|
| wp-erp | develop | 71cf5c206c1beaf15014ffd13eb8f4b0464f4e2c | 1,954 | 1,953 | Composer metadata: GPL-3.0; main plugin header: GPL-2.0-or-later. Declaration mismatch requires review. |
| erp-pdf-invoice | master | 7378df515daf934a8249664a50e1da9ed8f9c3ba | 80 | 80 | GPLv2 or later in plugin/readme; bundled font license notices retained. |
| erp-api | master | d86b3fd4f62d66dbee087a653a6e73b912e0c7c4 | 47 | 47 | GPL-2.0 LICENSE retained; API specifications/docs only. |
| erp-utils | main | 47574d25569439865d21d59fbe2e18fc70a6a41d | 6 | 6 | GPL-2.0 LICENSE retained. |
| employee-switching | master | ed515b7988bf30ff059ecdb7c778432632a9a0e0 | 4 | 4 | GPL-2.0-or-later LICENSE retained. |
| seeder | master | 005458284a3460077b4793ebcd8f11647237d310 | 9 | 9 | GPL2 declared in plugin header; no upstream root LICENSE file. |
| erp-cleaner | master | e461db1cc360485eb88429a6a04c923b13bd9ce0 | 2 | 2 | GPL2 declared in plugin header; no upstream root LICENSE file. |

## Separate bKash snapshot

The bKash PHP client was already merged into AI-OS at integrations/payment-adapters/bkash-upstream-snapshot/ (41/41 source files, MIT). This migration does not duplicate it.

## Explicit exclusions

- WP ERP's tracked .env file is excluded. Its .env.example and tests/pw/.env.example templates contain placeholders and are retained.
- No private keys, local secrets, SQL test-data dump, or Git metadata are imported.
- No source repository is modified by this migration.

## Safety and verification

Seeder can generate and truncate data. ERP Cleaner can delete WP ERP-created tables, roles and options. Both must remain inert and must never be run against production data.

Source-content verification: compare Git blob SHAs for every preserved upstream file against its pinned source commit.  
Tests: PHP lint, Composer validation/install, dependency/security scan, WordPress/API integration and runtime tests are NOT TESTED.  
Commercial/redistribution readiness: NOT VERIFIED; especially review WP ERP's conflicting GPL declarations and all bundled third-party licenses.
