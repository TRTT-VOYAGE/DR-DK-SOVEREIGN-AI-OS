# TRTT Voyage — 2027 Master Marketplace

This folder is the curated launch collection and static storefront code for the planned 2027 TRTT Voyage Master Website.

## Preview / source
- [Marketplace storefront](./index.html)
- [Product catalogue data](./catalog.json)
- [Storefront JavaScript](./assets/marketplace.js)
- [Storefront styles](./assets/marketplace.css)

## Current entries
- [bKash payment adapter reference](./b-kash/README.md) — technical review HOLD; not a live payment method.
- [TRTT-BUSINESS-OS ERP Suite](./TRTT-BUSINESS-OS/README.md) — seven source repositories; six pinned source repositories are now linked directly under this Marketplace folder.

## ERP source code lives here

The six canonical ERP source repositories are pinned as Git submodules under:
`marketplace/2027-launch/TRTT-BUSINESS-OS/sources/`.

| Source | Code path | Gate |
|---|---|---|
| erp-pdf-invoice | [source](./TRTT-BUSINESS-OS/sources/erp-pdf-invoice/) | REVIEW |
| seeder | [source](./TRTT-BUSINESS-OS/sources/seeder/) | LICENSE HOLD |
| erp-cleaner | [source](./TRTT-BUSINESS-OS/sources/erp-cleaner/) | LICENSE + DESTRUCTIVE HOLD |
| erp-api | [source](./TRTT-BUSINESS-OS/sources/erp-api/) | REVIEW |
| employee-switching | [source](./TRTT-BUSINESS-OS/sources/employee-switching/) | REVIEW |
| erp-utils | [source](./TRTT-BUSINESS-OS/sources/erp-utils/) | ADD-ON REVIEW |
| wp-erp | [canonical repository](https://github.com/TRTT-VOYAGE/wp-erp) | SECURITY HOLD — tracked `.env` |

Clone with `git clone --recurse-submodules https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS.git` to populate the six source trees.

## Intake rules
Each product/repository must have source and exact commit provenance, license/attribution review, dependency/security review, product purpose, integration/test status, and explicit launch gate.

**Important:** A catalogue listing is not a production integration, payment approval, commercial partnership, sale offer, or launch approval. This first version is a static catalogue UI only; there is no checkout, billing, merchant onboarding, or live payment processing.
