# Spider Web Golden Child — Factory Reference

**Human Owner:** ABU TAHER  
**AI engineering partner:** DIAMOND KING ASSISTANT  
**Factory:** TRTT-LOOP-BOSS-CORE  
**Historical Parent / Mother control hub:** [PR #616 — MERGED](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/616)  
**Golden Child baseline:** [PR #622 — MERGED](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/622)  
**Operating principle:** HUMAN LEADS. AI ASSISTS. GITHUB PROVES.

## Purpose

This directory defines the reusable Golden Child contract for the TRTT-VOYAGE Spider Web. Each repository-specific Child PR must be independently scoped, traceable to one target repository, and backed by exact GitHub evidence.

The Golden Child is a repeatable PR pattern—not a claim that the fleet is already connected or that background workers are running.

## Target model

| Layer | Logical target | Meaning |
|---|---:|---|
| GPU/NPU parallel capacity | 10,000 | Architecture capacity target; not provisioned hardware or active workers |
| LOOP activation | 100,000 | Logical orchestration target; not completed jobs |
| Full Spider Web | 1,000,000 | Sparse logical task namespace; not one million running jobs |

Implementations must remain bounded by actual GitHub permissions, workflow controls, repository policy and available runtime. Never convert a logical target into a live-capacity claim.

## Golden Child package

- [Child PR contract](./CHILD-PR-CONTRACT.md) — required lifecycle, scope and evidence rules.
- [Child manifest schema](./child-manifest.schema.json) — machine-readable minimum contract.
- [Example manifest](./child-manifest.example.json) — one repository-specific, public-only example.
- [Evidence record](./evidence-record.md) — required result labels and evidence fields.

## Factory cycle

1. Select one canonical repository identity.
2. Verify the most relevant merged parent and create one scoped feature branch from the current default branch.
3. Put all repository-specific implementation and evidence in that Child PR.
4. Keep public/private boundaries intact; never copy private data into public work.
5. Record exact head SHA, changed paths, checks and results.
6. Fix failures on the same branch and preserve the evidence trail.
7. Reuse the existing merged Parent / Mother baseline; do not create a replacement Mother PR. Child PRs are the normal unit of follow-up work, and merge only where the active governance delegation and all required gates permit it.
8. Update this repository's lineage/evidence record with the Child PR URL, exact head SHA, parent reference and final state. Do not rely on editing a merged PR.

## Current proof boundary

The Discovery Hub's measured 15-repository review reported 15/15 README reads, 84 README-reference lines and 28 directed repository pairs. These are documentation/navigation relationships only. They do not prove technical dependencies, API calls, runtime integrations, deployments or live orchestration.

**Historical Parent PR #616:** MERGED (see [GitHub record](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/616)).  
**Golden Child baseline PR #622:** MERGED; exact head `109f0cc6701c669f18ee505fec4116791b623667`.  
**Exact-head statuses / workflow runs for PR #622:** NOT TESTED / none returned.  
**Runtime activation:** NOT IMPLEMENTED / NOT VERIFIED.  
**Fleet-wide technical dependency graph:** NOT VERIFIED.
