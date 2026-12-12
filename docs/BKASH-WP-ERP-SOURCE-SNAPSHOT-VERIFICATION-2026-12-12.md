# bKash + WP ERP source snapshot verification

**Verification date:** 2026-12-12  
**Destination:** `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`, `main` at `92a37924b93ea6dfe3247e7b0741708ae7883a09`  
**Method:** compare every eligible source-tree path and Git blob SHA with the destination snapshot. All source and destination recursive trees returned `truncated=false`.

## Result

**PASS — 2,140 / 2,140 eligible source files match exactly by Git blob SHA.**

| Source repository | Pinned source commit | Destination path | Eligible files | Exact SHA matches |
|---|---|---|---:|---:|
| [bkash](https://github.com/TRTT-VOYAGE/bkash) | `f534abfc8d2762e6294e77b09817f331e1df8e46` | `integrations/payment-adapters/bkash-upstream-snapshot/` | 41 | 41 |
| [wp-erp](https://github.com/TRTT-VOYAGE/wp-erp) | `71cf5c206c1beaf15014ffd13eb8f4b0464f4e2c` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources-code/wp-erp/` | 1,951 | 1,951 |
| [erp-pdf-invoice](https://github.com/TRTT-VOYAGE/erp-pdf-invoice) | `7378df515daf934a8249664a50e1da9ed8f9c3ba` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources-code/erp-pdf-invoice/` | 80 | 80 |
| [erp-api](https://github.com/TRTT-VOYAGE/erp-api) | `d86b3fd4f62d66dbee087a653a6e73b912e0c7c4` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources-code/erp-api/` | 47 | 47 |
| [erp-utils](https://github.com/TRTT-VOYAGE/erp-utils) | `47574d25569439865d21d59fbe2e18fc70a6a41d` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources-code/erp-utils/` | 6 | 6 |
| [employee-switching](https://github.com/TRTT-VOYAGE/employee-switching) | `ed515b7988bf30ff059ecdb7c778432632a9a0e0` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources-code/employee-switching/` | 4 | 4 |
| [seeder](https://github.com/TRTT-VOYAGE/seeder) | `005458284a3460077b4793ebcd8f11647237d310` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources-code/wp-erp-seeder/` | 9 | 9 |
| [erp-cleaner](https://github.com/TRTT-VOYAGE/erp-cleaner) | `e461db1cc360485eb88429a6a04c923b13bd9ce0` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources-code/erp-cleaner/` | 2 | 2 |
| **Total** | | | **2,140** | **2,140** |

No missing or different blobs were found in the eligible source sets.

## WP ERP credential-file exclusions

The WP ERP source tree contains 1,954 blobs. Three local environment files are intentionally excluded from the destination snapshot:

- `.env`
- `.env.example`
- `tests/pw/.env.example`

The example environment file contains local database and administrator credential-shaped values. These files are not needed to preserve the application source and must not be copied into AI-OS. The destination contains the remaining **1,951 / 1,951** source blobs exactly.

This does **not** establish that the source repository's Git history is free of credentials. Any reused credentials must be reviewed and rotated by the Owner; this snapshot does not alter the source repository.

## Provenance and license notes

- **bKash:** MIT license file and original copyright notice retained.
- **WP ERP:** upstream plugin entry header identifies weDevs as author and declares GPL2. The source tree has no root-level `LICENSE` file; bundled components retain their own license/notice files. Review each bundled asset and dependency before redistribution or commercial packaging.
- **PDF Invoice:** upstream plugin header/readme declare GPLv2 / GPLv2-or-later. Bundled fonts and third-party assets retain their own notices; review those terms separately.
- **ERP API:** upstream `LICENSE` retained; repository metadata identifies GPL-2.0.
- **ERP Utils:** upstream `LICENSE` retained; repository metadata identifies GPL-2.0. Keep WP ERP Pro/proprietary boundaries under review.
- **Employee Switching:** upstream `LICENSE` retained; repository metadata identifies GPL-2.0.
- **Seeder and ERP Cleaner:** upstream plugin headers declare GPL2, but the upstream repositories do not contain a root-level `LICENSE` file. The existing snapshots preserve source notices and include license documentation based on those declarations; confirm redistribution rights before commercial bundling.

Every snapshot remains attributed to its original upstream repository and pinned commit. These are source snapshots, not claims that TRTT authored the upstream code or that source histories were combined.

## Safety and verification limits

- Seeder contains seed/truncate operations: do not run against production data.
- ERP Cleaner is destructive: do not activate or run against a live installation.
- No source repository was modified by this verification.
- No plugin was installed or activated.
- PHP lint, Composer install/validation, dependency/security scans, WordPress integration tests, API contract tests and runtime tests: **NOT TESTED**.
- bKash payment processing, merchant credentials, callback handling and live gateway integration: **NOT TESTED**.
- Product/production readiness: **NOT VERIFIED**.

**Conclusion:** the requested bKash + seven-repository WP ERP source content is already present in AI-OS at the paths above. This change records the independently rechecked evidence and corrects stale documentation; it does not duplicate the source files.
