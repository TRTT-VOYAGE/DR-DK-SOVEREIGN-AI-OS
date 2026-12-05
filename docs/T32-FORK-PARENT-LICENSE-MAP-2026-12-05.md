# T-32 — Fork parent and licence metadata map

**Date:** 2026-12-05  
**Source:** T-31 owner inventory snapshot  
**Scope:** 226 repositories marked `fork=true` in the T-31 snapshot.

## Current evidence

- **PASS:** 226 unique fork records are indexed in `inventory/t32-fork-parent-license-map-2026-12-05.json`.
- **NOT FETCHED:** parent repository identity, fork-level licence metadata, and parent licence metadata for all 226 records.
- **Workflow repair evidence:** execution-worker workflow PASS on T-32 head 9468dd0f; control-plane tests PASS (5 existing + 5 T-32 contracts). The dry-run CLI initially failed because script execution did not include repository root on PYTHONPATH; a follow-up correction is being validated.
- **NOT ASSESSED:** authorship, source provenance, licence compatibility, commercial-use rights, and security.
- **NOT AUTHORIZED:** upstream code inspection or modification, repository enrollment, or runtime activation.

The JSON is a complete *work queue/index*, not a completed parent/licence audit. Each row explicitly carries `PARENT_AND_LICENSE_METADATA_NOT_FETCHED` to prevent false claims.

## Why this boundary matters

A fork relationship does not establish ownership of upstream code. A GitHub licence label is metadata, not legal advice. Missing or `NOASSERTION` licence metadata does not prove that code is unlicensed or commercially reusable. Each upstream requires separate provenance and licence review before reuse or productization.

## Core repository resolution

Eight core aliases have a current repository mapping in the T-31/T-29 records. The ninth alias, `TRTT-VOYAGE-DOAMOND-KING--CHAT-GPT6`, did not return a matching repository in the current owner-scoped search. It remains **UNRESOLVED**; do not silently substitute `ALL-BACK-UP` or another repository.

## Enrollment gate

All 237 T-31 inventory repositories remain discovery-only. No fork is enrolled, no upstream code was changed, and runtime remains disabled. A repository can move beyond discovery only after parent identity, licence/provenance, owner permissions, CI/security, project purpose, and an explicit allowlist decision are verified.
