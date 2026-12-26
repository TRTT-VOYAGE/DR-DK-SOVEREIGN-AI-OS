# Master Bridge & Loop Order

![Master Bridge & Loop Order](COMPOUNDING-PR-STAIRCASE.svg)

## Required order — do not skip stages

1. **Six operating hubs / six diagrams**
   - Factory / LOOP BOSS CORE
   - Governance / TheRules
   - CRM Product
   - Discovery / Spider Web
   - Publishing
   - Presentation

2. **Finalize the 15-team map**
   - Give each team one primary repository, hub/work loop, bounded responsibility and evidence owner.
   - The 15-team map is an organizational routing design, not proof of autonomous live workers.

3. **Owner's 104 + 2 repository group**
   - 104 public non-fork repositories.
   - 2 supplemental support repositories: Workflow Engine and AI Team Platform.
   - Treat 106 as provisional arithmetic only until stable repository IDs and current identity-level inventory prove the unique total.
   - Do not mix fork records into this stage.

4. **Final stage: fork repositories through TRTT Open Source Continuation**
   - Use `TRTT-VOYAGE/TRTT-OPEN-SOURCE-CONTINUATION` as the fork-intake and provenance lane.
   - Verify repository ID, upstream, fork status, visibility, archive state, licence, privacy and permissions.
   - Route eligible, evidence-backed Draft work into `TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE`.
   - Keep fork lineage distinct from the 104 + 2 repository group.
   - Reconcile the 332-row later fork ledger against the older 352-row registry (263 shared names, 89 older-only, 69 later-only) before claiming complete fork coverage.

## Compounding rhythm

**1 → 2 → 4 → 8 → 16 → 32**

This is the cohort growth rhythm *inside each stage*. It does not mean creating empty PRs or claiming that repositories are connected before evidence exists.

## Mandatory restart-from-zero check for every run

1. Re-read Mother #682, the current task pool and append-only event chain.
2. Refresh the complete relevant repository inventory.
3. Verify stable repository identity, ownership, visibility, fork/archive state, default branch and permissions.
4. Read repository instructions and inspect workflow triggers, permissions and side effects.
5. Apply the First-Step Gate; mark unknown data NOT VERIFIED and unsafe work BLOCKED.
6. Make one bounded, useful change in a Draft PR.
7. Test the exact head SHA; record PASS, FAIL, SKIPPED and NOT TESTED separately.
8. Verify both lineage directions and update the evidence ledger before the next cohort.

## Five named Draft PR pools — visible from Trigger 6

The bridge metaphor is the naming system for real, bounded work PRs. Pool names are stable labels; they are not separate repositories, autonomous workers, or permission to merge.

| Pool ID | GitHub-visible pool name | Owns | Entry rule |
|---|---|---|---|
| P01 | **BRIDGE POOL** | Six operating hubs and their six diagrams; shared foundation and governance boundaries. | Hub scope, owner, source-of-truth repo and diagram evidence are identified. |
| P02 | **SPAN POOL** | The 15-team map; cross-hub handoffs, primary repository, bounded responsibility and evidence owner. | Each team has one accountable home and explicit handoff contract. |
| P03 | **STAIR POOL** | The 104 + 2 repository group; verified repository cohorts and staged onboarding. | Stable repository identity, ownership, visibility, default branch, permissions and workflow side effects are checked. |
| P04 | **SPIDER-WEB POOL** | Fork intake through TRTT-OPEN-SOURCE-CONTINUATION; upstream, licence, privacy, provenance and lineage. | Fork status and upstream identity are verified; uncertain licence/privacy cases remain WAITING or BLOCKED. |
| P05 | **LOOP POOL** | S01-first serial reviews, checkpoints, exact-head tests, two-way lineage and evidence repair. | Every claim is tied to an exact SHA and GitHub read-back; missing checks remain NOT TESTED. |

### GitHub naming contract

- PR title: `[P01-BRIDGE] <bounded task>`, `[P02-SPAN] <bounded task>`, `[P03-STAIR] <bounded task>`, `[P04-SPIDER-WEB] <bounded task>`, or `[P05-LOOP] <bounded task>`.
- Branch prefix: `pool/p01-bridge/`, `pool/p02-span/`, `pool/p03-stair/`, `pool/p04-spider-web/`, or `pool/p05-loop/`.
- Child work IDs: `P01-BRIDGE-001`, `P02-SPAN-001`, etc.; the GitHub PR number remains GitHub-assigned and is never renumbered.
- The pool ID, parent PR, direct dependency and exact head SHA must be recorded in the PR body and evidence ledger.
- The compounding rhythm `1 → 2 → 4 → 8 → 16 → 32` applies to verified, independent, bounded work items within a pool. It is a capacity pattern, not a quota. Never pad with empty, duplicate or unsafe PRs.
- Fork work stays in P04 and must not be mixed into the 104 + 2 P03 cohort.
- P05 is the cross-cutting verification loop; it does not bypass the entry gates of P01–P04.

**Trigger boundary:** the five preparation triggers establish and validate this architecture. The first pool-labelled child PR cohort is intended to become visible from Trigger 6, after its work items pass the entry gates. If a pool has no safe, useful task, it stays queued rather than receiving an empty PR.

## Authority and truth boundary

Owner's current decision (2026-12-26): all work stays in Draft PRs. No merge, ready-for-review transition, auto-merge, deployment, live publication, production write or hidden background execution. Only the human Owner may merge, and only after an explicit Owner order. Older repository-memory or AGENTS.md text describing delegated AI merges is superseded for this active project phase.

The Mother playbook currently records a historical public-ledger privacy audit blocker and unresolved inventory differences. Those gates must be cleared through evidence before claiming 100% completion. Diagram and plan updates do not themselves implement runtime loops or technical integrations.

**Status: ORDERED DESIGN DRAFT — not a completion or live-integration claim.**
