# TRTT-BUSINESS-OS — Marketplace Product Record

**Marketplace status:** TECHNICAL REVIEW — NOT A PRODUCTION OFFER  
**Product group:** ERP / HRM / CRM / Accounting extensions  
**Source of record:** [Godown PR #72](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN/pull/72), merged.

## Preserved source code

The marketplace contains seven WP ERP-related source snapshots as ordinary files under [vendor/](./vendor/). Each component has upstream attribution and a pinned source commit; see [Vendor Source Migration Record](./vendor/VENDOR-SOURCE-MIGRATION-RECORD.md).

| Repository | Preserved source location | Current gate |
|---|---|---|
| [wp-erp](https://github.com/TRTT-VOYAGE/wp-erp) | [vendor/wp-erp](./vendor/wp-erp/) | License declaration review; .env excluded and root example sanitized |
| [erp-pdf-invoice](https://github.com/TRTT-VOYAGE/erp-pdf-invoice) | [vendor/erp-pdf-invoice](./vendor/erp-pdf-invoice/) | License / bundled-font review |
| [erp-api](https://github.com/TRTT-VOYAGE/erp-api) | [vendor/erp-api](./vendor/erp-api/) | Documentation/specification only |
| [erp-utils](https://github.com/TRTT-VOYAGE/erp-utils) | [vendor/erp-utils](./vendor/erp-utils/) | GPL-2.0 notices retained |
| [employee-switching](https://github.com/TRTT-VOYAGE/employee-switching) | [vendor/employee-switching](./vendor/employee-switching/) | GPL-2.0-or-later notices retained |
| [seeder](https://github.com/TRTT-VOYAGE/seeder) | [vendor/seeder](./vendor/seeder/) | GPL2 header; destructive seed/truncate behavior |
| [erp-cleaner](https://github.com/TRTT-VOYAGE/erp-cleaner) | [vendor/erp-cleaner](./vendor/erp-cleaner/) | GPL2 header; destructive activation behavior |

The original Git submodules remain under [sources/](./sources/) as pinned source references. The vendor folders are the ordinary-file snapshots; the two mechanisms are not interchangeable.

## bKash payment adapter

The bKash PHP client is preserved separately at [integrations/payment-adapters/bkash-upstream-snapshot](../../../integrations/payment-adapters/bkash-upstream-snapshot/). Its 41-file MIT snapshot is already in the AI-OS default branch. It is an inspection-only source reference, not an enabled or tested payment integration.

## Safety and launch gates

- No source project is installed, activated, or executed by this catalogue.
- WP ERP's tracked .env file is excluded. The root .env.example is replaced with a placeholder-only template; tests/pw/.env.example and tests/_data/dump.sql are excluded.
- WP ERP's Composer metadata declares GPL-3.0 while its main plugin header declares GPL-2.0-or-later. Resolve the mismatch before redistribution or product bundling.
- Seeder can create/truncate data. ERP Cleaner can delete WP ERP tables, roles and options. Never run either against production.
- Preserve upstream copyright and license notices, including bundled font and other third-party notices.
- PHP lint, Composer validation/install, security scans, WordPress integration, API and runtime tests: NOT TESTED.
- No checkout, subscription, payment processing, merchant account, pricing or commercial authorization is implemented by this catalogue page.

The vendor source copies are ordinary tracked files. The sources directories are pinned Git submodules and require recursive submodule checkout.
