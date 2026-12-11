# TRTT Voyage — 2027 Master Marketplace

This folder is the curated launch collection and static storefront code for the planned 2027 TRTT Voyage Master Website.

## Preview / source
- [Marketplace storefront](./index.html)
- [Product catalogue data](./catalog.json)
- [Storefront JavaScript](./assets/marketplace.js)
- [Storefront styles](./assets/marketplace.css)

## Current entries
- [bKash payment adapter reference](./b-kash/README.md) — technical review HOLD; not a live payment method.
- [TRTT-BUSINESS-OS ERP Suite](./TRTT-BUSINESS-OS/README.md) — seven source repositories, six pinned Git submodules; technical/legal review required.

## ERP code location
The six ERP source repositories are already pinned in AI-OS at:
`integrations/TRTT-BUSINESS-OS/sources/`.
The Marketplace uses those canonical source links; it does not duplicate or fork their code into a second copy.

| Source | Marketplace source path | Gate |
|---|---|---|
| erp-pdf-invoice | [source](../../integrations/TRTT-BUSINESS-OS/sources/erp-pdf-invoice/) | REVIEW |
| seeder | [source](../../integrations/TRTT-BUSINESS-OS/sources/seeder/) | LICENSE HOLD |
| erp-cleaner | [source](../../integrations/TRTT-BUSINESS-OS/sources/erp-cleaner/) | LICENSE + DESTRUCTIVE HOLD |
| erp-api | [source](../../integrations/TRTT-BUSINESS-OS/sources/erp-api/) | REVIEW |
| employee-switching | [source](../../integrations/TRTT-BUSINESS-OS/sources/employee-switching/) | REVIEW |
| erp-utils | [source](../../integrations/TRTT-BUSINESS-OS/sources/erp-utils/) | ADD-ON REVIEW |
| wp-erp | [canonical repository](https://github.com/TRTT-VOYAGE/wp-erp) | SECURITY HOLD — tracked `.env` |

## Intake rules
Each product/repository must have source and exact commit provenance, license/attribution review, dependency/security review, product purpose, integration/test status, and explicit launch gate.

**Important:** A catalogue listing is not a production integration, payment approval, commercial partnership, sale offer, or launch approval. This first version is a static catalogue UI only; there is no checkout, billing, merchant onboarding, or live payment processing.
