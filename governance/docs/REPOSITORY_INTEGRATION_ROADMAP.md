# DR-DK Repository Integration Roadmap

## Objective
Operate TRTT repositories through a governed federated control plane. This is not a monorepo migration: every repository keeps its own history, default branch, releases and source of truth.

## Control plane
- **Sovereign OS:** `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS` — policy, registry, integration contracts and orchestration design.
- **Command Center:** `TRTT-VOYAGE/trttvoyage-diamond-king-chatgpt-6` — operator interface, memory and GitOps workflows.
- **Profile hub:** `TRTT-VOYAGE/abu-taher` — identity/profile project candidate.

## Integration batches
The machine-readable routing queue is `registry/integration-batches.json`. It prioritizes the control plane, then TRTT operational products, then creative/learning projects. Queue membership is not enrollment or authorization.

## Required gate for each repository
1. Confirm repository identity, owner permissions, fork/upstream relationship and source provenance.
2. Review license, README, source tree, default branch and current maintenance state.
3. Inspect Actions/workflows, token permissions, secrets references, dependencies and security alerts without exposing secret values.
4. Define a capability contract: allowed read paths, permitted branch/PR actions, tests, rollback approach and prohibited actions.
5. Keep runtime disabled until review is complete and enrollment is explicitly approved.
6. Enable read-only inspection, then dry-run, then narrowly scoped PR creation. Routine low-risk PR completion may be autonomous only when repository protections and checks permit it.
7. Keep live publishing, Telegram distribution, production deployment, DNS, security settings and destructive operations approval-gated.

## Inventory reconciliation
The current discovery registry has 190 organization-search results, while the connected owner listing returned 100 records on its first page and zero on the second. These views are not yet reconciled. The registry therefore continues to state `inventory_complete: false`; no completeness claim is made.

## Initial batch decision
- Batch 00: OS, Command Center and profile hub are core/pilot candidates. Existing dispatcher behavior remains read-only/dry-run; runtime-wide integration is not claimed.
- Batch 01: Blog, news bot, newspaper bot fork, affiliate compass, invoice SaaS and TRTT AI are review-queue items. News-bot security review is mandatory before execution.
- Batch 02: creative and learning projects are review-queue items.
- Third-party forks, templates and open-source mirrors are not automatically integrated. Upstream and license checks come first.

## Current limitations
No repository-wide agent runtime, universal adapter, GitLab mirror, Blogger draft automation or Telegram distribution is verified by this roadmap. This document and registry define the next controlled implementation steps; they do not claim those systems are already operational.
