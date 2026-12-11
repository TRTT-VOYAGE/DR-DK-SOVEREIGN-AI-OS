# TRTT-BUSINESS-OS — Marketplace Product Record

**Marketplace status:** TECHNICAL REVIEW — NOT A PRODUCTION OFFER  
**Product group:** ERP / HRM / CRM / Accounting extensions  
**Source of record:** [Godown PR #72](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN/pull/72), merged.

## Source code — inside this Marketplace folder

The six canonical source repositories are pinned as Git submodules directly below `sources/`. Their full source trees and original histories are retrieved when cloning AI-OS with `--recurse-submodules`.

| Repository | Code location | Current gate |
|---|---|---|
| [wp-erp](https://github.com/TRTT-VOYAGE/wp-erp) | Direct link only | **SECURITY HOLD** — tracked `.env` |
| [erp-pdf-invoice](https://github.com/TRTT-VOYAGE/erp-pdf-invoice) | [source tree](./sources/erp-pdf-invoice/) | REVIEW REQUIRED |
| [seeder](https://github.com/TRTT-VOYAGE/seeder) | [source tree](./sources/seeder/) | **LICENSE HOLD** |
| [erp-cleaner](https://github.com/TRTT-VOYAGE/erp-cleaner) | [source tree](./sources/erp-cleaner/) | **LICENSE + DESTRUCTIVE HOLD** |
| [erp-api](https://github.com/TRTT-VOYAGE/erp-api) | [source tree](./sources/erp-api/) | REVIEW REQUIRED |
| [employee-switching](https://github.com/TRTT-VOYAGE/employee-switching) | [source tree](./sources/employee-switching/) | REVIEW REQUIRED |
| [erp-utils](https://github.com/TRTT-VOYAGE/erp-utils) | [source tree](./sources/erp-utils/) | ADD-ON BOUNDARY REVIEW |

## Safety and launch gates

- `wp-erp` remains excluded from recursive source checkout until its tracked `.env` is removed from the source history and any reused credentials are rotated.
- `seeder` and `erp-cleaner` have no clear root license declaration; redistribution/commercial bundling is on hold pending rights confirmation.
- `erp-cleaner` documents destructive activation behavior. Never enable on a live site.
- Preserve upstream copyright and license notices; review GPL obligations and proprietary WP ERP Pro boundaries.
- PHP lint, dependency installation, security scan, WordPress integration tests, API tests and runtime tests: **NOT TESTED**.
- No checkout, subscription, payment processing, merchant account, pricing or commercial authorization is implemented by this catalogue page.

## Retrieve code

From the AI-OS repository root:

```bash
git clone --recurse-submodules https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS.git
```

The six source trees will be populated at `marketplace/2027-launch/TRTT-BUSINESS-OS/sources/` at their pinned commits.
