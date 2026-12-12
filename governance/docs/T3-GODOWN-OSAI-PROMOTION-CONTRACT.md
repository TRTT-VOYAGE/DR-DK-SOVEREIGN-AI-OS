# T-3 — Ideas Godown to DR-DK OS-AI Promotion Contract

**Owner:** Abu Taher  
**AI collaborator:** Diamond King  
**Control plane:** DR-DK SOVEREIGN AI OS 👑💎  
**Status:** Governance contract; repository-wide extraction and product releases remain separate evidence-gated work.

## Purpose

Define how ideas discovered in owner-managed and forked repositories move from the private Ideas Godown into OS-AI governance, implementation repositories and the public product showroom. The Godown remains the private intake/reference store. OS-AI remains the governance and orchestration layer. Product repositories remain independent sources of truth.

## Source classes

- **Owner original candidate:** GitHub reports `fork=false`. This is not proof of authorship; inspect commit history and contributor rights before making ownership claims.
- **Fork/bridge:** GitHub reports `fork=true`. Record parent/source repositories and exact source commit. Treat upstream code as read-only unless a separate, compatible contribution process is approved.
- **Unknown:** Missing or conflicting metadata. Hold until resolved.
- **Private source:** Access only within the owner's explicitly authorized scope. Never expose private repository names, URLs, source contents, or personal data in public showroom assets.

## Promotion lifecycle

`DISCOVERED → IDENTITY_VERIFIED → PROVENANCE_RECORDED → LICENSE_REVIEWED → IDEA_EXTRACTED → DUPLICATE_CHECKED → SECURITY_REVIEWED → VALUE_TRIAGED → OWNER_APPROVED → IMPLEMENTATION_PR → TESTED → SHOWROOM_CANDIDATE → LIVE_VERIFIED`.

Every transition must carry an evidence record. A failed or missing gate moves the item to `HOLD`; incompatible rights, unsafe content, or irreconcilable provenance moves it to `REJECTED`. AI-generated recommendations are proposals, not owner approval.

## Minimum idea evidence record

1. Stable idea ID and title.
2. Problem, intended user and expected outcome.
3. Source repository URL, repository ID, fork flag, upstream parent/source and commit SHA.
4. Exact source paths and short evidence excerpts/links.
5. License SPDX identifier, license text URL, NOTICE/copyright obligations and reuse decision.
6. Existing Godown modules/ideas checked for duplicates.
7. Security, privacy, dependency and maintenance risks.
8. Feasibility, effort, user value and product fit.
9. Decision, reviewer, timestamp and next action.
10. Target implementation repository and PR/release evidence, if promoted.

## Product showroom admission rules

The showroom must never be a gallery of unverified demos. A product can be labelled **LIVE VERIFIED** only when all of the following are recorded:

- A distinct implementation repository and release commit/tag.
- License/provenance and attribution review.
- Passing relevant tests/build and security checks, with timestamps and commit SHA.
- Privacy/data-handling documentation and no committed secrets.
- Accessible, responsive core user journey and production smoke-test evidence.
- Actual production URL checked from the public internet.
- Owner release authorization and rollback instructions.

Use truthful labels: `IDEA`, `IN REVIEW`, `IN DEVELOPMENT`, `TESTED`, `PREVIEW`, `LIVE VERIFIED`, `PAUSED`, `REJECTED`. Never promote a preview, workflow artifact, README claim or source repository to a live product without production evidence.

## Product domains

- **Tools & SaaS:** requirements, threat model, input validation, authentication/authorization where needed, rate limits, privacy, tests, dependency review, accessibility and release evidence.
- **News & research:** named sources, timestamps, corroboration, factual/analysis distinction, corrections, source links and editorial approval. Draft generation is not publication.
- **Blog & theme:** one canonical theme source; validated Blogger XML; mobile/desktop rendering; accessibility; SEO/canonical/structured-data checks; performance; affiliate disclosure; backup/rollback; owner preview and explicit Blogger publish authorization.

## Repository and publishing boundaries

- Do not flatten independent repositories or rewrite upstream history.
- Preserve license, copyright, NOTICE and source attribution. An idea may be reimplemented independently; code copying requires compatible rights and compliance.
- No blind upstream synchronization or mass changes across forks.
- No private source content in public documentation.
- A PR merge is not a deployment. A GitHub Pages build is not proof of Blogger publication. No Blogger, Cloudflare or Vercel production change without explicit authorization for that target action.
- No direct push to `main`; use scoped feature branches, PRs, tests and read-back verification.
- Keep append-only task, decision, test and release receipts.

## Current baseline (2026-12-04)

- The private Ideas Godown now contains a T-3 discovery register with 236 unique repository names from the current public search snapshot (226 fork-search hits and 10 non-fork hits). Per-repository parent/license verification and idea extraction are still pending.
- The Godown also contains the T-3 ideas-to-showroom master blueprint. This public contract deliberately does not link to private warehouse files or expose private source metadata.
- Existing OS-AI repository inventory and product-factory workflows provide starting infrastructure. Their presence does not prove that the 236 repositories have been individually audited or that any new product has been released.

## Execution batches

Process in batches of 10 repositories. Finish identity, parent, license and provenance checks before extracting ideas. Deduplicate against the Godown tree. Promote only selected, evidence-backed ideas into OS-AI decisions and a separate implementation PR. Keep a batch ledger with explicit `PASS / FAIL / NOT TESTED / NOT VERIFIED / BLOCKED` states.
