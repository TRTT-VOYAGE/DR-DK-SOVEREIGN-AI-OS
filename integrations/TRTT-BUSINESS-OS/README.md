# TRTT-BUSINESS-OS — ERP Suite

**Owner:** Abu Taher · **Workspace:** DR-DK SOVEREIGN AI OS  
**Purpose:** ERP-only source collection for the planned 2027 TRTT Voyage Master Website.  
**Source of record:** [Godown PR #72](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN/pull/72), merged at `9ea726ce703911a2f09fad2852b971ef6bb83715`.

## Source-code status

All seven WP ERP source repositories have tracked source snapshots in AI-OS under [Marketplace 2027 Launch](../../marketplace/2027-launch/TRTT-BUSINESS-OS/sources-code/). The separate bKash SDK snapshot is under [payment adapters](../payment-adapters/bkash-upstream-snapshot/).

**Verification: 2,140 / 2,140 eligible source files match their pinned upstream Git blob SHAs.** See the [dated verification report](../../docs/BKASH-WP-ERP-SOURCE-SNAPSHOT-VERIFICATION-2026-12-12.md) for exact commits, paths, exclusions and license notes.

| Repository | Purpose | Tracked source snapshot | Files | Gate |
|---|---|---|---:|---|
| [wp-erp](https://github.com/TRTT-VOYAGE/wp-erp) | WordPress ERP core: HRM, CRM, accounting | [source](../../marketplace/2027-launch/TRTT-BUSINESS-OS/sources-code/wp-erp/) | 1,951 | Three local env files excluded; runtime NOT TESTED |
| [erp-pdf-invoice](https://github.com/TRTT-VOYAGE/erp-pdf-invoice) | PDF invoice/payment export | [source](../../marketplace/2027-launch/TRTT-BUSINESS-OS/sources-code/erp-pdf-invoice/) | 80 | GPLv2+; bundled fonts/asset review |
| [erp-api](https://github.com/TRTT-VOYAGE/erp-api) | API Blueprint documentation | [source](../../marketplace/2027-launch/TRTT-BUSINESS-OS/sources-code/erp-api/) | 47 | GPL-2.0; documentation snapshot |
| [erp-utils](https://github.com/TRTT-VOYAGE/erp-utils) | ERP/Pro utilities and extension metadata | [source](../../marketplace/2027-launch/TRTT-BUSINESS-OS/sources-code/erp-utils/) | 6 | GPL-2.0; add-on boundary review |
| [employee-switching](https://github.com/TRTT-VOYAGE/employee-switching) | Employee/account switching plugin | [source](../../marketplace/2027-launch/TRTT-BUSINESS-OS/sources-code/employee-switching/) | 4 | GPL-2.0 |
| [seeder](https://github.com/TRTT-VOYAGE/seeder) | Dummy-data seeding and WP-CLI commands | [source](../../marketplace/2027-launch/TRTT-BUSINESS-OS/sources-code/wp-erp-seeder/) | 9 | GPL2 headers; seed/truncate safety hold |
| [erp-cleaner](https://github.com/TRTT-VOYAGE/erp-cleaner) | WP ERP cleanup utility | [source](../../marketplace/2027-launch/TRTT-BUSINESS-OS/sources-code/erp-cleaner/) | 2 | GPL2 header; destructive safety hold |

## License, security and runtime boundaries

1. Preserve original weDevs and other upstream authors, copyright notices, licenses and third-party asset notices. WP ERP's plugin header declares GPL2; PDF Invoice declares GPLv2 or later. ERP API, ERP Utils and Employee Switching retain their GPL-2.0 LICENSE files. Seeder and ERP Cleaner plugin headers declare GPL2 but their upstream repositories have no root LICENSE file; confirm rights before commercial bundling.
2. The WP ERP snapshot intentionally excludes `.env`, `.env.example` and `tests/pw/.env.example`; these contain local database/admin credential-shaped values. The upstream repository remains unchanged and still needs independent credential/history review.
3. Seeder contains seed/truncate operations; never run against production data.
4. ERP Cleaner can delete WP ERP-created tables, roles and options. Never activate on a live installation.
5. Review bundled PDF fonts/assets and WP ERP Pro/proprietary boundaries before redistribution or commercial packaging.
6. PHP lint, Composer install/validation, vulnerability scan, WordPress integration tests, API contract tests and runtime tests: **NOT TESTED**.
7. bKash merchant credentials, callbacks and live payment processing: **NOT TESTED**. The preserved SDK is a source snapshot, not an enabled payment integration.

## Source references

- [Full source import manifest](../../marketplace/2027-launch/TRTT-BUSINESS-OS/sources-code/SOURCE-IMPORT-MANIFEST.md)
- [bKash + WP ERP snapshot verification](../../docs/BKASH-WP-ERP-SOURCE-SNAPSHOT-VERIFICATION-2026-12-12.md)
- Existing Git submodule pointers under Marketplace are supplementary references. Tracked snapshots above remain accessible without recursive submodule checkout.

No upstream repository was modified or deleted. These snapshots preserve upstream content; they do not claim TRTT authored the upstream code or that the products are integrated, tested or production-ready.
