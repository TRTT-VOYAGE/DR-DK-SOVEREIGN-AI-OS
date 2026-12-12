# Earlier source-code snapshot inventory

**Status:** Historical snapshot inventory; not the canonical complete vendor copy.  
**Canonical ordinary-file snapshots:** [../vendor/](../vendor/) with pinned commits in [VENDOR-SOURCE-MIGRATION-RECORD.md](../vendor/VENDOR-SOURCE-MIGRATION-RECORD.md).

The sources-code folder contains earlier partial/full copies. Do not use this table to claim that all seven repositories were fully copied here.

| Repository | Upstream files at pinned source | Exact source files present here | Result |
|---|---:|---:|---|
| wp-erp | 1,954 | 1,951 | 3 environment-template/config files absent from this earlier copy; no .env copied |
| erp-pdf-invoice | 80 | 80 | Complete source-file snapshot |
| erp-api | 47 | 47 | Complete source-file snapshot |
| erp-utils | 6 | 6 | Complete source-file snapshot |
| employee-switching | 4 | 4 | Complete source-file snapshot |
| seeder | 9 | 0 | Not copied in this earlier folder |
| erp-cleaner | 2 | 2 | Complete source-file snapshot; an additional license notice is present |

The separate bKash source snapshot is already present at integrations/payment-adapters/bkash-upstream-snapshot/ (41 source files, MIT).

The canonical vendor snapshot includes all seven WP ERP-related repositories as ordinary files, excluding only the tracked WP ERP .env file. Example templates are retained there. See the migration record for exact commits and license boundaries.

PHP lint, Composer validation/install, dependency/security scanning, WordPress integration and runtime tests remain NOT TESTED. Production readiness remains NOT VERIFIED.
