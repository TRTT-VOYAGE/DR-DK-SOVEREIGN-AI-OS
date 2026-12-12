# Eight-repository source-code collection

Status: complete source-tree intake assembled in this PR branch. This is a source archive, not a claim that the applications are integrated, tested, or production-ready.

Destination: `marketplace/2027-launch/source-vault/<repository>/`

| Repository | Upstream branch | Pinned source commit | Files included |
|---|---|---|---:|
| [bkash](https://github.com/TRTT-VOYAGE/bkash) | `master` | `f534abfc8d2762e6294e77b09817f331e1df8e46` | 41 |
| [wp-erp](https://github.com/TRTT-VOYAGE/wp-erp) | `develop` | `71cf5c206c1beaf15014ffd13eb8f4b0464f4e2c` | 1,951 |
| [seeder](https://github.com/TRTT-VOYAGE/seeder) | `master` | `005458284a3460077b4793ebcd8f11647237d310` | 9 |
| [erp-cleaner](https://github.com/TRTT-VOYAGE/erp-cleaner) | `master` | `e461db1cc360485eb88429a6a04c923b13bd9ce0` | 2 |
| [erp-pdf-invoice](https://github.com/TRTT-VOYAGE/erp-pdf-invoice) | `master` | `7378df515daf934a8249664a50e1da9ed8f9c3ba` | 80 |
| [erp-api](https://github.com/TRTT-VOYAGE/erp-api) | `master` | `d86b3fd4f62d66dbee087a653a6e73b912e0c7c4` | 47 |
| [employee-switching](https://github.com/TRTT-VOYAGE/employee-switching) | `master` | `ed515b7988bf30ff059ecdb7c778432632a9a0e0` | 4 |
| [erp-utils](https://github.com/TRTT-VOYAGE/erp-utils) | `main` | `47574d25569439865d21d59fbe2e18fc70a6a41d` | 6 |

Total source files added under the eight source-vault folders: **2,140**.

## Provenance and license
- Every included file retains its upstream relative path and original Git blob object ID; file contents were not rewritten.
- Original LICENSE/COPYING/NOTICE and copyright files are included wherever present in each upstream tree.
- The upstream links and pinned commits above identify the exact source snapshots.
- These are independently licensed projects. Read and comply with each repository's own license and notices; do not assume one license applies to all eight.
- This is an archival source intake only. No package was installed, activated, executed, or integrated.

## Security exclusions
The following WP ERP environment/local configuration files were excluded:
- `wp-erp/.env`
- `wp-erp/.env.example`
- `wp-erp/tests/pw/.env.example`

A filename-based exclusion was also applied for private-key/certificate files and paths named secrets or credentials. A full content-based secret scan has **NOT BEEN RUN**.

## Validation
- All eight source repositories and branch refs resolved: PASS.
- All eight recursive source trees returned complete (not truncated): PASS.
- Source blob references assembled into the AI-OS Git tree: PASS.
- Byte-for-byte read-back of all 2,140 files: NOT TESTED.
- Secret scanning, license compatibility review, language-specific lint/tests, dependency audit, and integration/runtime tests: NOT TESTED.
- Production readiness: NOT VERIFIED.
