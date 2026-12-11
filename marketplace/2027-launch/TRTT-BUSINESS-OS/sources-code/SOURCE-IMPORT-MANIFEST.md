# Marketplace source-code intake manifest

Snapshot date: 2026-12-12

## Imported source
- bKash SDK: 41 files already staged in this PR from TRTT-VOYAGE/bkash, pinned source snapshot commit `f534abfc8d2762e6294e77b09817f331e1df8e46`; MIT license retained.
- WP ERP: selected core files copied from TRTT-VOYAGE/wp-erp at `71cf5c206c1beaf15014ffd13eb8f4b0464f4e2c`. This is a selected-file extract, NOT the complete 1,954-blob upstream tree. The complete upstream repository remains available as a pinned submodule under `../sources/wp-erp`.
- WP ERP Seeder: complete text-file source snapshot copied from TRTT-VOYAGE/seeder at `005458284a3460077b4793ebcd8f11647237d310` (9 source files), plus GPL-2.0-or-later license text.
- WP ERP Cleaner: complete source snapshot copied from TRTT-VOYAGE/erp-cleaner at `e461db1cc360485eb88429a6a04c923b13bd9ce0` (2 source files), plus GPL-2.0-or-later license text.

## Exclusions and safety
- No `.env`, `.env.example`, private key, credential, or local configuration file was imported from WP ERP.
- Seeder contains data-generation / seed and truncate operations. Do not run against production data.
- ERP Cleaner is destructive: its documented purpose is to delete WP ERP-created data, tables, roles, and options. Do not activate or run against any live installation.
- Files are preserved as source references only. No plugin was installed, activated, or executed.

## Licensing notes
- bKash retains its upstream MIT license and copyright notice.
- WP ERP license metadata and published terms describe GPL licensing; inspect exact upstream declarations before redistribution or combining components.
- Seeder and ERP Cleaner main plugin headers declare GPL2; WP ERP's published terms state WP-ERP and extensions are GPL-2.0-or-later unless otherwise stated. The added LICENSE files document that declaration for scanners; they do not create new rights.
- License documentation PRs in the TRTT-VOYAGE forks remain separate owner-review items until merged.

## Validation
- Source files were copied from pinned commit snapshots; Git blob content hashes are preserved.
- PHP lint, Composer install/validation, dependency/security audit, WordPress integration tests, and runtime tests: NOT TESTED.
- Production readiness: NOT VERIFIED / BLOCKED pending test and security review.
