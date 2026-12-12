# Vendor Source Snapshots

These directories preserve upstream source files for review. They are not integrated, activated, security-approved, or production-ready. Each component keeps its upstream source commit and attribution record.

| Component | Source snapshot | Source files | License evidence / boundary |
|---|---|---:|---|
| WP ERP | [wp-erp](./wp-erp/) | 1,950 exact + 1 sanitized template | composer.json says GPL-3.0 while wp-erp.php says GPL-2.0-or-later. Resolve this declaration mismatch before redistribution or product bundling. Root .env.example is placeholder-only; .env, tests/pw/.env.example and tests/_data/dump.sql are excluded. |
| PDF Invoice | [erp-pdf-invoice](./erp-pdf-invoice/) | 80 | Plugin/readme declare GPLv2 or later; bundled font notices retained. |
| ERP API | [erp-api](./erp-api/) | 47 | GPL-2.0 license file retained. This is API documentation/specification, not a running API server. |
| ERP Utilities | [erp-utils](./erp-utils/) | 6 | GPL-2.0 license file retained. |
| Employee Switching | [employee-switching](./employee-switching/) | 4 | GPL-2.0-or-later license retained. |
| Seeder | [seeder](./seeder/) | 9 | Plugin header declares GPL2; no root LICENSE file exists in the source snapshot. Contains seed/truncate operations; never run against production data. |
| ERP Cleaner | [erp-cleaner](./erp-cleaner/) | 2 | Plugin header declares GPL2; no root LICENSE file exists in the source snapshot. Activation deletes WP ERP data; never activate on a live site. |

## Separate payment adapter

The bKash PHP client is already preserved separately at [integrations/payment-adapters/bkash-upstream-snapshot](../../../../integrations/payment-adapters/bkash-upstream-snapshot/) (41 source files, MIT). It is not duplicated here and is not an enabled payment integration.

## Import boundaries

- Source files are preserved from the pinned commits listed in VENDOR-SOURCE-MIGRATION-RECORD.md.
- WP ERP's local .env is excluded. Its root .env.example is replaced with a placeholder-only template; tests/pw/.env.example and tests/_data/dump.sql are excluded.
- Upstream copyright headers, license files and third-party notices are retained.
- No source project is activated, executed, or represented as a TRTT-original product.
- PHP lint, Composer validation/install, dependency/security scanning, WordPress integration tests, API tests and runtime tests: NOT TESTED.
- Production readiness and commercial redistribution rights: NOT VERIFIED. Review the WP ERP license declaration mismatch and all third-party notices before release.
