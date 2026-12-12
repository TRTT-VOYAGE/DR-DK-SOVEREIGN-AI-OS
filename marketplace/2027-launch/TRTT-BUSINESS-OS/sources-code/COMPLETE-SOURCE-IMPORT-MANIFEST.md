# Complete ERP source import manifest

All seven ERP repositories are vendored as ordinary files in this directory.
Each directory was copied from the exact pinned Git commit below.

| Repository | Pinned commit | License/source note |
|---|---|---|
| wp-erp | 71cf5c206c1beaf15014ffd13eb8f4b0464f4e2c | Upstream declares GPL; original notices retained |
| erp-pdf-invoice | 7378df515daf934a8249664a50e1da9ed8f9c3ba | README declares GPL-2.0-or-later |
| seeder | a7bd05558327077c329b3a037646bbf0f876c52d | GPL-2.0-or-later license file added in TRTT fork; plugin header declares GPL2 |
| erp-cleaner | 576b668b942cd6f3e4ddf25a7d2724cee2c79271 | GPL-2.0-or-later license file added in TRTT fork; plugin header declares GPL2 |
| erp-api | d86b3fd4f62d66dbee087a653a6e73b912e0c7c4 | API Blueprint documentation/specification, not a server implementation |
| employee-switching | ed515b7988bf30ff059ecdb7c778432632a9a0e0 | GPL-2.0-or-later |
| erp-utils | 47574d25569439865d21d59fbe2e18fc70a6a41d | GPL-2.0 |

The separate bKash snapshot is already vendored at
`marketplace/2027-launch/payment-gateways/bkash/` (41/41 files, MIT).

## Exclusions
Environment files (`.env*`) and private-key-like files (`*.pem`, `*.key`,
`id_rsa*`, `id_ed25519*`) are excluded. Git metadata is not copied.
No source plugin is activated or executed by this import.

## Safety and validation
Seeder includes seed/truncate operations. ERP Cleaner is destructive and can
remove WP ERP data, tables, roles, and options. Never run either against live
production data. This is source preservation, not a production-ready product.
PHP lint, Composer validation/install, dependency/security scanning, WordPress
integration tests, and runtime/payment tests must be reported separately and
remain NOT TESTED until actually run.
