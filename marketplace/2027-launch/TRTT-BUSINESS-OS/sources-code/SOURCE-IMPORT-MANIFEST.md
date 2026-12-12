# Source-code intake record — historical folder

This file records the earlier sources-code intake only. It is not the canonical complete vendor manifest. The ordinary-file source snapshots for all seven WP ERP-related repositories are tracked under [../vendor/](../vendor/); see [VENDOR-SOURCE-MIGRATION-RECORD.md](../vendor/VENDOR-SOURCE-MIGRATION-RECORD.md).

The bKash PHP client is already preserved separately at integrations/payment-adapters/bkash-upstream-snapshot/ (41 source files, MIT).

## Earlier source-code folder state

- wp-erp — 1,951 of 1,954 source files in this folder. The three omitted paths are environment templates/configuration.
- erp-pdf-invoice — 80/80 source files.
- erp-api — 47/47 source files.
- erp-utils — 6/6 source files.
- employee-switching — 4/4 source files.
- seeder — 0/9 source files in this folder.
- erp-cleaner — 2/2 source files, plus a separate license notice.

## Safety and validation

The canonical vendor snapshot excludes WP ERP's local .env, tests/pw/.env.example and tests/_data/dump.sql; its root .env.example is replaced by a placeholder-only template. Seeder includes seed/truncate operations. ERP Cleaner can delete WP ERP-created tables, roles and options. Never run either against production data.

No source plugin was installed, activated, or executed. PHP lint, Composer validation/install, dependency/security scans, WordPress integration and runtime tests remain NOT TESTED. Commercial readiness is NOT VERIFIED.
