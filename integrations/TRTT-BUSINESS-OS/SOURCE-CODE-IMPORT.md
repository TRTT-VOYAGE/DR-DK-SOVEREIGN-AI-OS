# TRTT-BUSINESS-OS — AI-OS Source Linkage Record

**Change:** Place six pinned Git submodule pointers directly inside the 2027 Marketplace folder; retain one security-held direct link.  
**Godown provenance:** [PR #72](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN/pull/72), merged at `9ea726ce703911a2f09fad2852b971ef6bb83715`.  
**Marketplace implementation:** [PR #544](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/pull/544), merged before this relocation.

## Source pointers

| Repository | Pinned source commit | Marketplace submodule path | Gate |
|---|---|---|---|
| erp-pdf-invoice | `7378df515daf934a8249664a50e1da9ed8f9c3ba` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources/erp-pdf-invoice` | REVIEW |
| seeder | `005458284a3460077b4793ebcd8f11647237d310` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources/seeder` | LICENSE HOLD |
| erp-cleaner | `e461db1cc360485eb88429a6a04c923b13bd9ce0` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources/erp-cleaner` | LICENSE + DESTRUCTIVE HOLD |
| erp-api | `d86b3fd4f62d66dbee087a653a6e73b912e0c7c4` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources/erp-api` | REVIEW |
| employee-switching | `ed515b7988bf30ff059ecdb7c778432632a9a0e0` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources/employee-switching` | REVIEW |
| erp-utils | `47574d25569439865d21d59fbe2e18fc70a6a41d` | `marketplace/2027-launch/TRTT-BUSINESS-OS/sources/erp-utils` | ADD-ON BOUNDARY REVIEW |

## Explicit exclusions and controls

- **wp-erp:** direct link only. Its pinned source tree contains a tracked `.env`; do not add it as a submodule until the source tree is cleaned and any reused credentials are rotated.
- The six source repositories are linked by Git mode `160000` at their exact commits. The previous `integrations/TRTT-BUSINESS-OS/sources/` pointers are removed in the same commit, so no duplicate source links remain.
- Submodule pointers preserve independent source histories and do not establish compatibility, legal redistribution rights or production readiness.
- `seeder` and `erp-cleaner` have no clear root license declaration in the inspected source. `erp-cleaner` has documented destructive activation behavior.
- No dependency installation, PHP lint, security scan, WordPress integration test, API test or runtime test was run.

## Retrieval

Run `git clone --recurse-submodules https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS.git` to populate the six source trees at their pinned commits, inside the Marketplace folder.

## Status

- Six pinned submodule pointers: **PROPOSED IN THIS PR**.
- wp-erp: **HOLD — SECURITY**.
- seeder / erp-cleaner: **HOLD — LICENSE / SAFETY**.
- Production readiness: **BLOCKED / NOT VERIFIED**.
