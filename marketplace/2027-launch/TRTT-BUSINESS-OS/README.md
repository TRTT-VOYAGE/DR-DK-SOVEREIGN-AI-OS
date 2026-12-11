# TRTT-BUSINESS-OS — Marketplace Product Record

**Marketplace status:** TECHNICAL REVIEW — NOT A PRODUCTION OFFER  
**Product group:** ERP / HRM / CRM / Accounting extensions  
**Source of record:** [Godown PR #72](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN/pull/72), merged.

## Source code

The canonical source code is pinned as six Git submodules in the AI-OS workspace. The Marketplace points to those exact source trees; it does not duplicate their content.

| Repository | Code location in AI-OS | Current gate |
|---|---|---|
| [wp-erp](https://github.com/TRTT-VOYAGE/wp-erp) | Direct link only | **SECURITY HOLD** — tracked `.env` |
| [erp-pdf-invoice](https://github.com/TRTT-VOYAGE/erp-pdf-invoice) | [source tree](../../../integrations/TRTT-BUSINESS-OS/sources/erp-pdf-invoice/) | REVIEW REQUIRED |
| [seeder](https://github.com/TRTT-VOYAGE/seeder) | [source tree](../../../integrations/TRTT-BUSINESS-OS/sources/seeder/) | **LICENSE HOLD** |
| [erp-cleaner](https://github.com/TRTT-VOYAGE/erp-cleaner) | [source tree](../../../integrations/TRTT-BUSINESS-OS/sources/erp-cleaner/) | **LICENSE + DESTRUCTIVE HOLD** |
| [erp-api](https://github.com/TRTT-VOYAGE/erp-api) | [source tree](../../../integrations/TRTT-BUSINESS-OS/sources/erp-api/) | REVIEW REQUIRED |
| [employee-switching](https://github.com/TRTT-VOYAGE/employee-switching) | [source tree](../../../integrations/TRTT-BUSINESS-OS/sources/employee-switching/) | REVIEW REQUIRED |
| [erp-utils](https://github.com/TRTT-VOYAGE/erp-utils) | [source tree](../../../integrations/TRTT-BUSINESS-OS/sources/erp-utils/) | ADD-ON BOUNDARY REVIEW |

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

This checks out the six pinned source repositories at their exact commits.
