# TRTT-BUSINESS-OS — Marketplace Product Record

**Marketplace status:** TECHNICAL REVIEW — NOT A PRODUCTION OFFER  
**Product group:** ERP / HRM / CRM / Accounting extensions  
**Source of record:** [Godown PR #72](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN/pull/72), merged.

## Actual source-code snapshots in AI-OS

The source snapshots are ordinary tracked files inside this repository; they are not merely links or submodule pointers. The [dated verification report](../../../docs/BKASH-WP-ERP-SOURCE-SNAPSHOT-VERIFICATION-2026-12-12.md) records the source commit pins and exact blob-SHA comparison: **2,140 / 2,140 eligible files match**.

| Repository | Snapshot path | Files | Gate |
|---|---|---:|---|
| [wp-erp](https://github.com/TRTT-VOYAGE/wp-erp) | [source tree](./sources-code/wp-erp/) | 1,951 | Three local env files excluded; no runtime validation |
| [erp-pdf-invoice](https://github.com/TRTT-VOYAGE/erp-pdf-invoice) | [source tree](./sources-code/erp-pdf-invoice/) | 80 | GPLv2+; bundled font/asset license review |
| [erp-api](https://github.com/TRTT-VOYAGE/erp-api) | [source tree](./sources-code/erp-api/) | 47 | GPL-2.0; API documentation snapshot |
| [erp-utils](https://github.com/TRTT-VOYAGE/erp-utils) | [source tree](./sources-code/erp-utils/) | 6 | GPL-2.0; WP ERP Pro boundary review |
| [employee-switching](https://github.com/TRTT-VOYAGE/employee-switching) | [source tree](./sources-code/employee-switching/) | 4 | GPL-2.0 |
| [seeder](https://github.com/TRTT-VOYAGE/seeder) | [source tree](./sources-code/wp-erp-seeder/) | 9 | GPL2 headers; seed/truncate safety hold |
| [erp-cleaner](https://github.com/TRTT-VOYAGE/erp-cleaner) | [source tree](./sources-code/erp-cleaner/) | 2 | GPL2 header; destructive activation hold |

The bKash SDK is maintained separately as a payment adapter: [bKash source snapshot — 41 files](../../../integrations/payment-adapters/bkash-upstream-snapshot/). It retains its upstream MIT license and attribution.

Existing Git submodule pointers under `sources/` are supplementary source references; they are not required to access the tracked snapshots above. The source repositories remain independent canonical repositories.

## Safety and launch gates

- The WP ERP source snapshot excludes `.env`, `.env.example` and `tests/pw/.env.example`. The upstream repository still contains these local files; the source repository was not changed and any reused credentials require separate review/rotation.
- Seeder contains seed/truncate operations. Never run against production data.
- ERP Cleaner documents destructive behavior affecting WP ERP-created data, tables, roles and options. Never activate on a live site.
- Preserve all upstream author, copyright, license and third-party asset notices. Review bundled fonts and WP ERP Pro/proprietary boundaries before redistribution or commercial packaging.
- PHP lint, dependency installation, security scan, WordPress integration tests, API tests and runtime tests: **NOT TESTED**.
- No checkout, subscription, payment processing, merchant account, pricing or commercial authorization is implemented by this catalogue page.
- Production readiness: **NOT VERIFIED**.

## Source inventory and provenance

See [SOURCE-IMPORT-MANIFEST.md](./sources-code/SOURCE-IMPORT-MANIFEST.md) and the [full snapshot verification report](../../../docs/BKASH-WP-ERP-SOURCE-SNAPSHOT-VERIFICATION-2026-12-12.md). The snapshots preserve source content, not upstream Git history, and do not imply TRTT authored the upstream code.
