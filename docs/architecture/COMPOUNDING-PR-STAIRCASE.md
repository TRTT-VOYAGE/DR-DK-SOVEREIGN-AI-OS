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

## Scope crosswalk — keep the different counts separate

These numbers describe different layers and must not be added together or substituted for one another:

| Count / artefact | Meaning | Evidence boundary |
|---|---|---|
| **6 hubs** | Six operating/accountability domains: Factory, Governance, CRM, Discovery, Publishing, Presentation. | Six-hub system map records 6 unique hub IDs and 8 documented edges; cross-hub runtime is NOT IMPLEMENTED. |
| **15 teams** | The 15-team / 15-primary-repository organizational work-team mapping, grouped into five lanes: 2 Command & Governance, 3 Discovery & Planning, 4 Execution & Automation, 1 Evidence & Observability, 5 Product & Domain Pods. | The 2026-12-23 snapshot records 15 unique repository names and 15 unique repository IDs. It is an organizational mapping, not 15 running agents or live integrations. |
| **15-slot Master Blueprint** | A separate logical topology: 6 hubs, 5 supporting engines and 4 domain/portfolio slots; 14 repository-backed endpoints plus one reserved ALL-LIVE logical module. | It is explicitly distinct from the 15-repository team manifest. |
| **104 + 2** | Owner-declared target group: 104 public non-fork repositories plus two supplemental support repositories (Workflow Engine and AI Team Platform). | 106 is provisional arithmetic until a current identity-level inventory confirms unique repository IDs and scope. The 104 + 2 census is not the 15-team count. |
| **Fork ledger** | Fork candidates handled only in P04 through TRTT-OPEN-SOURCE-CONTINUATION. | The later 332-row ledger and older 352-row registry remain unreconciled: 263 shared, 89 older-only, 69 later-only. No full coverage claim. |

**Important cohort distinction:** a separate historical “Batch 2 — 15 repositories” preflight is not the 15-team manifest. That preflight itself records PARTIAL_PREFLIGHT_RECORDED, no base SHAs captured, licence review incomplete, full source review incomplete, tests not run and gate decision NOT VERIFIED. Do not reuse it as proof that the 15 teams or 104 + 2 group are fully onboarded.

### Source records for the pool gates

- Six-hub topology and charter: loop-boss/architecture/six-hub-system-map.json and six-hub-responsibility-charter.md on Mother #682's Draft branch.
- 15-team map: loop-boss/architecture/diamond-king-15-repository-team.json, DIAMOND-KING-15-TEAM-REPOSITORY-MAPPING.md, and DIAMOND-KING-15-REPOSITORY-TEAM-TOPOLOGY.md.
- 104 + 2 and inventory blockers: Mother #682 and its 2026-12-24 inventory evidence; current 436-record snapshot is not a full current-state or historical-content audit.
- Fork reconciliation: CORE #719 and Open Source Continuation Mother #17/#19; identity-level and licence/provenance checks remain separate gates.
- Serial evidence: CORE #682 register and S19–S24 loop evidence PRs.

## Five named Draft PR pools — visible from Trigger 6

The bridge metaphor is the naming system for real, bounded work PRs. Pool names are stable labels; they are not separate repositories, autonomous workers, or permission to merge.

| Pool ID | GitHub-visible pool name | Owns | Entry rule |
|---|---|---|---|
| P01 | **BRIDGE POOL** | Six operating hubs and their six diagrams; shared foundation and governance boundaries. | Hub scope, owner, source-of-truth repo and diagram evidence are identified. |
| P02 | **SPAN POOL** | The 15-team map; cross-hub handoffs, primary repository, bounded responsibility and evidence owner. | Each team has one accountable home and explicit handoff contract. |
| P03 | **STAIR POOL** | The 104 + 2 repository group; verified repository cohorts and staged onboarding. | Stable repository identity, ownership, visibility, default branch, permissions and workflow side effects are checked. |
| P04 | **SPIDER-WEB POOL** | Fork intake through TRTT-OPEN-SOURCE-CONTINUATION; upstream, licence, privacy, provenance and lineage. | Fork status and upstream identity are verified; uncertain licence/privacy cases remain WAITING or BLOCKED. |
| P05 | **LOOP POOL** | S01-first serial reviews, checkpoints, exact-head tests, two-way lineage and evidence repair. | Every claim is tied to an exact SHA and GitHub read-back; missing checks remain NOT TESTED. |

## Preparation readiness before the first pool-labelled child PR

| Pool | Verified now | Still required before child PR fan-out | State |
|---|---|---|---|
| P01 BRIDGE | Six-hub JSON parses; 6 unique hub IDs and 8 documented edges. Six-hub charter names the six canonical responsibilities. | Six individual hub diagrams and current repository/ownership read-back. The existing master diagram is a blueprint, not six live systems. | PARTIAL |
| P02 SPAN | 15-team JSON parses; 15 unique repository names and IDs; lane counts reconcile to 2 + 3 + 4 + 1 + 5 = 15. | Refresh the 2026-12-23 identity snapshot and confirm the team-to-hub hand-offs; no named maintainers or live agents are inferred. | PARTIAL |
| P03 STAIR | TheRules graph snapshot (2026-12-22) parses with 104 public non-fork nodes, 104 unique repository IDs and 771 portfolio-reference edges. It explicitly contains both support IDs: AI Team Platform 1504763916 and Workflow Engine 1504804121. Discovery's older mirror has 89 nodes (2026-12-18). | Reconcile the Owner-defined 104 target list against those two support IDs before treating them as additional; do not double-count. Revalidate all current identities and permissions; resolve the separate 386-vs-436 target discrepancy. The 104 graph edges are README portfolio references, not technical/runtime connections. | PARTIAL / BLOCKED for completion claims |
| P04 SPIDER-WEB | Re-read the 2026-12-15 352-record CORE registry and the 2026-12-25 332-row Open Source CSV. Both parse; each has unique names. A case-insensitive repository-name comparison reproduces 263 shared, 89 older-only and 69 newer-only. | The comparison is name-only, not stable-ID reconciliation. Reconcile by repository ID, upstream, fork/visibility/archive state, licence and privacy; confirm exclusions and current live state before any fork task. | BLOCKED for full coverage |
| P05 LOOP | S01–S24 lifecycle, changed-file lists/patch responses and exact-head PR workflow lookups were re-read. | Keep repeating the S01-first loop; resolve missing/failed/pending checks. Align stale wording in green-merger.yml with the current 2026-12-26 Owner-only merge decision before treating its policy message as current. | PARTIAL |

**Policy note:** the current green-merger workflow has read-only permissions and explicitly says it never approves, enables auto-merge or merges. Its message about an older “active Owner portfolio delegation” is stale against the Owner's current Draft-only / Owner-only merge decision. The separate auto-pilot.yml workflow is push-triggered and has contents: read; its visible steps are tests/validators, not a merge action. This source inspection does not prove every workflow in the repository is safe; the full workflow inventory still requires a trigger/permission/side-effect audit.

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
