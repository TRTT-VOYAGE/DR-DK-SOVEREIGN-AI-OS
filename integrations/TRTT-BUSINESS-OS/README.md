# TRTT-BUSINESS-OS — ERP Suite

**Owner:** Abu Taher · **Workspace:** DR-DK SOVEREIGN AI OS  
**Purpose:** ERP-only source collection for the planned 2027 TRTT Voyage Master Website.  
**Source of record:** [Godown PR #72](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN/pull/72), merged at `9ea726ce703911a2f09fad2852b971ef6bb83715`.

## Marketplace source location

The six pinned ERP source repositories now live as Git submodule pointers directly under [Marketplace 2027 Launch](../../marketplace/2027-launch/TRTT-BUSINESS-OS/sources/). This integration folder retains the ERP-only catalogue and provenance. The source repositories remain independent canonical repositories.

| Repository | Purpose | Marketplace code path | Gate |
|---|---|---|---|
| [wp-erp](https://github.com/TRTT-VOYAGE/wp-erp) | WordPress ERP core: HRM, CRM, accounting | Direct link only | **SECURITY HOLD** — tracked `.env` |
| [erp-pdf-invoice](https://github.com/TRTT-VOYAGE/erp-pdf-invoice) | PDF invoice/payment export | [source](../../marketplace/2027-launch/TRTT-BUSINESS-OS/sources/erp-pdf-invoice/) | REVIEW REQUIRED |
| [seeder](https://github.com/TRTT-VOYAGE/seeder) | Dummy-data seeding and WP-CLI commands | [source](../../marketplace/2027-launch/TRTT-BUSINESS-OS/sources/seeder/) | **LICENSE HOLD** |
| [erp-cleaner](https://github.com/TRTT-VOYAGE/erp-cleaner) | WP ERP cleanup utility | [source](../../marketplace/2027-launch/TRTT-BUSINESS-OS/sources/erp-cleaner/) | **LICENSE + DESTRUCTIVE HOLD** |
| [erp-api](https://github.com/TRTT-VOYAGE/erp-api) | API Blueprint documentation | [source](../../marketplace/2027-launch/TRTT-BUSINESS-OS/sources/erp-api/) | REVIEW REQUIRED |
| [employee-switching](https://github.com/TRTT-VOYAGE/employee-switching) | Employee/account switching plugin | [source](../../marketplace/2027-launch/TRTT-BUSINESS-OS/sources/employee-switching/) | REVIEW REQUIRED |
| [erp-utils](https://github.com/TRTT-VOYAGE/erp-utils) | ERP/Pro utilities and extension metadata | [source](../../marketplace/2027-launch/TRTT-BUSINESS-OS/sources/erp-utils/) | ADD-ON BOUNDARY REVIEW |

Exact branches, commit pins, license notes and gate statuses: [repositories.json](repositories.json). Detailed provenance: [SOURCE-CODE-IMPORT.md](SOURCE-CODE-IMPORT.md). Submodule configuration is at repository root: [`.gitmodules`](../../.gitmodules).

## Retrieve the linked source code

Clone AI-OS with submodules enabled:

```bash
git clone --recurse-submodules https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS.git
```

This populates the six linked source repositories inside `marketplace/2027-launch/TRTT-BUSINESS-OS/sources/` at their pinned commits.

## Safety and licensing gates

1. **wp-erp:** excluded from submodules because its pinned source tree contains a tracked `.env`. Do not add it until the source is cleaned, any usable secrets are invalidated, and reused credentials are rotated.
2. **seeder:** no clear license declaration was found. Redistribution or commercial bundling is on hold pending rights confirmation. Seed/truncate commands can delete existing business data.
3. **erp-cleaner:** no clear license declaration was found. Activation is documented to delete WP ERP-created tables, roles and options. Never enable on a live system; isolated tests, backup and explicit Owner approval are required.
4. Preserve every source license, copyright notice and third-party asset notice. Review GPL obligations and WP ERP Pro/proprietary boundaries before product bundling.
5. Dependency installation, PHP lint, vulnerability scan, WordPress integration tests, API contract tests and runtime tests have not been performed.

## Status

- Six pinned submodule pointers under Marketplace: **PROPOSED IN THIS PR**.
- wp-erp submodule: **HOLD — tracked .env risk**.
- seeder / erp-cleaner commercial redistribution: **HOLD — license not declared**.
- Runtime integration and compatibility: **NOT TESTED**.
- Production readiness: **BLOCKED / NOT VERIFIED**.

No source repository was modified or deleted. This directory is ERP-only; payment adapters such as bKash remain separately catalogued.
