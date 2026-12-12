# T-33 — Nine-repository SaaS portfolio architecture

**Date:** 2026-12-05  
**Status:** Discovery and product definition — not nine completed SaaS products.

## Executive finding

The nine owner-designated aliases do not currently represent nine finished SaaS products. Live inspection resolved eight repositories. Their roles are mixed: a publishing website, an AI/GitOps control plane, an owner command desk, a concept-stage human–AI journal, a browser-local tools collection, a founder profile, a private idea warehouse, and a private continuity vault. The ninth alias did not resolve to a live repository.

The correct strategy is to create nine distinct product hypotheses only where a real customer problem exists, while keeping internal governance and private repositories separated from customer-facing runtime. Do not convert a profile or private memory store into a multi-tenant SaaS merely to reach a count of nine.

## Verified portfolio

| # | Current repository | Proposed product direction | Evidence status |
|---|---|---|---|
| 1 | [TRTT-VOYAGE-ALL-LIVE](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-ALL-LIVE) | Creator & Publishing Operations | Existing website/tooling; SaaS validation not done |
| 2 | [DR-DK-SOVEREIGN-AI-OS](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS) | Governed GitOps & AI Workflow Control Plane | Control-plane prototype; Agent Bridge and cross-repo execution unproven |
| 3 | [Command Center](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-) | Project Command & Evidence Workspace | Internal owner workspace; external SaaS not validated |
| 4 | [Learning Journey](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-) | Evidence-Linked Project Journal | Concept documentation; roadmap says Stage 0 |
| 5 | [DR-DK-SAAS-NEW](https://github.com/TRTT-VOYAGE/DR-DK-SAAS-NEW) | Tools & Workflow Studio | Browser-local MVP and standalone tools |
| 6 | [ABU-TAHER](https://github.com/TRTT-VOYAGE/ABU-TAHER) | Evidence-Backed Portfolio Builder (hypothesis) | Founder profile; product problem not validated |
| 7 | [DK-IDEAS-GODOWN](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN) | Ideas & Provenance Workspace | Private warehouse; not a customer SaaS |
| 8 | [Private Vault](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT) | Personal Continuity & Backup Vault | Protection documentation; no SaaS; visibility mismatch |
| 9 | `TRTT-VOYAGE-DOAMOND-KING--CHAT-GPT6` | UNASSIGNED | Exact owner-scoped lookup returned 404; no substitution |

Full repository IDs, live visibility, licence evidence, existing role, candidate problem, current stage and exit gates are in `registry/t33-nine-saas-portfolio.json`.

## Important verified risks and boundaries

1. **Private Vault visibility mismatch:** GitHub reports the repository as PUBLIC, while its README describes a private workspace and its protection rules require private-record handling. No visibility change was made. Owner decision required.
2. **Ideas Godown:** currently PRIVATE and contains preserved/imported material. Its README says copied material is not automatically original TRTT work. Do not copy snapshots into a public product without provenance and licence review.
3. **Licensing:** six repositories have a root LICENSE file whose text declares an MIT grant scoped to original work by Abu Taher or contributors who granted rights. That does not automatically license third-party code/assets. Godown and Private Vault have no root LICENSE file in the live root listing.
4. **Originality:** all eight resolved repositories report `fork=false`; this only establishes that GitHub does not mark the repository itself as a fork. It does not prove every file is original or free of third-party restrictions.
5. **Autonomy:** T-32 validated a bounded OS-AI execution worker and read-only dry-run control plane. It did not prove a connected Agent Bridge, cross-repository autonomous changes, or headless live content publishing.

## Product delivery sequence

### Portfolio foundation
- Maintain one product identity, one target customer, one core workflow and one evidence gate per product.
- Keep shared authentication, billing, telemetry and publishing services as optional shared infrastructure only after separate architecture and privacy review.
- Keep each product's source of truth in its own repository.

### Build order proposal
1. **Tools & Workflow Studio** — existing browser-local tools provide the most concrete starting point for a focused customer workflow.
2. **Diamond Journey Project Journal** — concept and MVP roadmap already exist; complete problem validation and build a local prototype.
3. **Governed GitOps Control Plane** — extend the T-32 prototype only after proving the Agent Bridge and one explicitly opted-in repository.
4. **Creator & Publishing Operations** — select one workflow and test it without publishing live.
5. **Project Command & Evidence Workspace** — separate customer workspace from owner-only control functions.
6. **Ideas & Provenance Workspace** — build clean-room code outside the private warehouse.
7. **Personal Continuity Vault** — resolve privacy and encryption architecture before any customer data.
8. **Evidence-Backed Portfolio Builder** — only proceed if interviews establish a distinct paying-user problem.
9. **Ninth repository** — wait for exact repository identity; no build until resolved.

## Release gate for every SaaS

A product may be called **MVP** only when a user can complete its core workflow with tests and evidence. It may be called **SaaS-ready** only after authentication, tenant isolation, authorization, privacy, security, data export/deletion, backups/restore, monitoring, accessibility, cost model and operational support are verified. It may be called **live** only after a separately approved deployment and public URL check.

No customer accounts, billing, production service, revenue, certifications, uptime or security guarantees are claimed by this plan.
