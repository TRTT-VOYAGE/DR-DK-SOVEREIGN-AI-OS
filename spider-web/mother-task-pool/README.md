# DIAMOND KING LOOP — Permanent Mother Task Pool

**Human Owner:** ABU TAHER  
**AI engineering partner:** DIAMOND KING ASSISTANT  
**Repository:** TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE  
**Registry ID:** `DKLP-20261224-001`  
**Current task-pool promotion marker:** `T-16` — do not increment without an Owner promotion command.

## Current Operator Control Panel — 2026-12-25

**Mode:** PREPARED — AWAITING OWNER MASTER PROMOTION  
**Activation command:** `MASTER PROMOTE` (বাংলা alias: `মাস্টার প্রমোট`)  
**Next finite cycle:** `CONTINUE`  
**Execution status:** BLOCKED until the hard preflight blockers in [the Operating Playbook](../OPERATING-PLAYBOOK.md) are resolved and exact-head validation passes. No cross-repository PR work has started from this preparation update.

| Control | Current rule / evidence |
|---|---|
| LOOP | Owner's four-step INSPECT → BUILD → RECORD → STOP |
| Batch | Up to 15 verified eligible repositories; independent work may be parallel/interleaved |
| PR lifecycle | OPENED → REVIEW → TEST → ELIGIBLE FOR OWNER APPROVAL → OWNER-ONLY MERGE |
| Assistant limit | Stage 4; stop and wait |
| Mother #682 | OPEN / NEVER MERGE / NEVER CLOSE |
| Task records | 125; status counts: DONE=34, ACTIVE=2, QUEUED=86, BLOCKED=2, WAITING_FOR_OWNER=1 |
| Canonical public target set | 104 unique repositories |
| Last recorded public inventory | 436 = 104 non-forks + 332 fork candidates (2026-12-24 snapshot) |
| Owner-stated 386 target | NOT_RECONCILED; DKLP-0122 WAITING_FOR_OWNER |
| Event log | 102 records; event 27 is privacy-redacted with its original hash preserved as a chain anchor; records 97–101 use the integrity overlay |
| Private lane | Separate; never publish private identities or contents |

**Start here:** [Operating Playbook](../OPERATING-PLAYBOOK.md) · [Master Architecture Blueprint](../../loop-boss/architecture/MASTER-SPIDER-WEB-GUP-GITOPS-BLUEPRINT.md) · [Architecture diagram](../../loop-boss/architecture/assets/master-spider-web-gup-blueprint.svg) · [Machine-readable task pool](task-pool.json) · [Schema](task-pool.schema.json) · [Append-only events](events.jsonl)

### Current hard blockers

1. Event records 97–101 are verified through the explicit integrity overlay. Event 27 is a documented privacy-redaction exception: its sensitive payload fields are replaced in the current public projection, its original event hash remains the chain anchor, and the redacted payload is pinned in the overlay.
2. The current task-pool projection, event 27, and nine public contract/architecture files on this branch are redacted. Historical commits and tree/blob contents across 573 enumerated head refs, plus repository fork inventory/content, have not been exhaustively audited; full history remediation remains blocked. Current-head containment PR #701 was merged by Owner on 2026-12-25T17:50:54Z.

The current four-step LOOP and PR Staircase in the machine-readable contracts are authoritative. Older five-step cycle descriptions below are retained as historical context only; they do not override the current four-step LOOP.

---

## Purpose

This directory is the durable task registry and continuity index for the DIAMOND KING LOOP / Spider Web work. It preserves the original Owner brief, task IDs, repository scope, dependencies, Parent → Golden Child lineage, exact PR/head references, evidence, blockers and next actions across separately invoked sessions.

## Permanent Mother PR rule

The dedicated Mother PR that introduces this registry is a **permanent, never-merge control record**.

- Never merge this Mother PR.
- Never close it as completed or delete its branch.
- Keep the current task projection in `task-pool.json`.
- Append every state transition to `events.jsonl`; do not rewrite or remove earlier events.
- Keep the event hash chain valid. The validator checks sequence, previous hash and event hash.
- Every Golden Child PR must reference the Mother PR URL and a stable task ID.
- Child PRs must branch from the target repository's current default branch, not from the Mother PR branch.
- The Mother PR is an index and control record, not a dependency that gets merged into product code.

## Golden Child chain rules

1. Select one task from this registry.
2. Run the First-Step Gate: repository identity, ownership, permissions, scope, duplicates, dependencies, risk, privacy, acceptance criteria and rollback.
3. Create one focused Child PR for one coherent task in one repository.
4. Put the Mother PR URL, task ID, parent task ID (if any), generation and evidence links in the Child PR.
5. Keep the Child PR open for review and validation. Do not merge without explicit Owner approval.
6. Do not start a dependent next-generation Child until the prior Child is merged and its exact merge SHA is read back from the default branch.
7. Update the task projection and append an event in this Mother PR after each verified milestone.
8. Mark unverified connections as `NOT_VERIFIED`; a README link or portfolio listing is not a technical Spider Web edge.

## Status vocabulary

- `QUEUED` — preserved in the pool; First-Step Gate not yet passed.
- `ACTIVE` — currently being implemented.
- `BLOCKED` — a named dependency, permission or risk prevents progress.
- `WAITING_FOR_OWNER` — an explicit Owner decision is required.
- `WAITING_FOR_MERGE` — Child PR is open; merge/read-back is pending.
- `DONE` — acceptance criteria are met and evidence is recorded.
- `CANCELLED` — explicitly retired; the history remains.

Gate status is tracked separately: `NOT_RUN`, `PASS`, `FAIL`, `BLOCKED`, `NOT_VERIFIED`.

## Integrity and privacy remediation

- `event-integrity-overlay.json` — explicit effective-hash overlay for records 97–101 plus a privacy-redaction tombstone for event 27. The tombstone retains the original event hash as a chain anchor and stores only the sanitized public payload.
- `privacy-remediation.json` — sanitized exposure findings, current-branch containment evidence, and outstanding branch/ref/fork history scope. No force-push or history rewrite has been performed.

## Files

- `task-pool.json` — current task-state projection and mission backlog.
- `task-pool.schema.json` — machine-readable registry contract.
- `events.jsonl` — append-only source task event history; records 97–101 are verified through the explicit integrity overlay.
- `validate_task_pool.py` — standard-library validator for task identity, dependencies, cycles and event integrity.
- `test_validate_task_pool.py` — regression tests for duplicate IDs, missing dependencies, cycles, Mother never-merge policy and event tampering.
- Current latest Child task: `DKLP-0118` — manual recovery exercise evidence schema/validator; PR [#694](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/694), status `WAITING_FOR_MERGE`, First-Step Gate `PASS`, exact-head checks `8/8 PASS` (PR #694).
- `.github/workflows/mother-task-pool-validation.yml` — read-only CI validation on relevant pull requests and feature-branch pushes.

## Truth boundary

This registry is durable in the Mother PR branch and is updated through commits to that branch. It does not create an always-on worker, scheduler, automatic PR generator, automatic merge, hosted database or live 104-repository integration.

Latest registry read-back: 118 task records, 104 unique public target repositories, 53 events; latest event hash `1d2cbf138ae3613e0a437e55c80eed69b66530896952794f59e7e6554e034e92`. PR #694 remains OPEN because the Four-Pillar contract records `assistant_may_merge=false`; its 13 regression tests and 8/8 exact-head checks passed. Mother PR #682 remains OPEN / NEVER MERGE / NEVER CLOSE. The 104-repository target remains a declared scope until every technical connection is individually evidenced.

## Owner Spider Web linking contract — 2026-12-25

The Owner-defined Spider Web is a navigation and traceability network, not a GitHub product feature.

- **Spider:** this permanent Mother PR #682, at [TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE#682](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/682).
- **Nodes:** each distinct repository and its recorded PRs.
- **Threads/edges:** recognized cross-repository PR references in descriptions, using `OWNER/REPOSITORY#NUMBER`.
- Every new repository PR description must link back to Mother #682.
- Every Child PR description must link to its direct Parent PR as well as Mother #682.
- The Mother Task Pool records repository, task, PR number/URL, generation, parent/child lineage, gate/check/evidence status and onboarding state.
- A cross-reference is a navigation/traceability edge only. It does not create Git branch ancestry, technical/API integration or runtime dependency.
- GitHub cross-links may be rendered automatically; notifications remain subject to each user's subscription and notification settings.

Example references:

```text
TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE#682
TRTT-VOYAGE/REPOSITORY-NAME#123
```

Mother PR #682 remains OPEN / NEVER MERGE / NEVER CLOSE.

## Owner LOOP cycle contract — 2026-12-25

LOOP is the Owner's finite, manually promoted five-step work cycle, not a GitHub feature or always-on process.

1. **Read:** read Mother PR #682, the task pool, previous cycle records and the remaining eligible repositories.
2. **Plant Parent:** open a real Parent PR in one eligible, not-yet-onboarded repository; link Mother #682.
3. **Open Children:** open real Child PRs in distinct new eligible repositories; link both Mother #682 and each direct Parent PR.
4. **Tie Spider Web threads:** add verified `OWNER/REPOSITORY#NUMBER` cross-references and URLs to PR descriptions.
5. **Write Mother ledger:** record repositories, tasks, PR numbers/URLs, lineage, gates, checks, evidence, onboarding state and remaining eligible repository count.

**One completed five-step sequence equals one LOOP cycle.** Stop after step 5. Start again at step 1 only when the Owner explicitly sends `CONTINUE`. No automatic repetition or autonomous infinite execution.

When the verified eligible unonboarded repository count reaches zero, stop opening new repository PRs and report **LOOP COMPLETE** with the final inventory evidence. Repair, audit, tests, evidence reconciliation and reporting may continue only when requested.

Every PR must contain real work; no duplicate repository within a cycle or against the ledger. Do not merge without explicit Owner approval. Mother #682 is permanent and must never be merged or closed.

This contract defines a manually promoted workflow; it does not claim that a background scheduler or autonomous loop exists.

## Owner GPU STYLE batch execution contract — 2026-12-25

GPU STYLE means multi-repository parallel or interleaved work, not serial execution that waits for one repository to finish before starting the next.

1. **Batch size:** include up to 15 verified eligible repositories in one batch.
2. **Uniform work:** apply the same bounded scope and governance to each repository: verify its identity/permissions/gates, make one real reviewable change, open a PR with Mother #682 (and direct Parent reference for Child PRs), then record the evidence and lineage in the Mother ledger.
3. **Failure isolation:** if one repository is blocked, mark that repository **BLOCKED** in Mother #682 with the reason and required resolution. Continue the other eligible repositories; one blocker must not stop the whole batch.
4. **Batch report:** after the batch, report all repositories together, including completed, blocked, skipped and remaining counts, PR links, lineage, checks, evidence and blocker reasons.

The five-step LOOP contract remains the outer manually promoted cycle. GPU STYLE changes the scheduling inside a batch: independent repository work may overlap or be interleaved. It does not bypass dependencies, permissions, reviews, branch protection, security gates or tests. No fake/empty/duplicate/count-only PRs; no merge without explicit Owner approval. Never exceed 15 repositories. The next batch/cycle starts only after the Owner sends CONTINUE.

**Truth boundary:** GPU STYLE is a workflow policy. It does not imply GPU hardware use, guaranteed simultaneous API execution, an always-on worker, background scheduler or autonomous execution.


## Owner's exact Bridge definition — bidirectional PR-to-Mother ledger link (2026-12-25)

The Owner defines a **Bridge** as the connection between two shores:

- **One shore:** permanent Mother Task Pool, [TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE#682](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/682).
- **Other shore:** a distinct new repository that has not yet entered the Spider Web.
- **The Bridge itself:** a real PR opened in that new repository, with the Mother #682 reference in its description, plus the reciprocal repository + PR link recorded in the Mother ledger.

A bridge is **BRIDGE_COMPLETE only when both directions exist and are read-back verified**:

1. Open a real PR in the new repository.
2. Put `TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE#682` and the Mother PR URL in that PR's description.
3. Record the exact repository identity, task ID, PR number and URL, generation, parent lineage, gates/checks and evidence in Mother #682.
4. Verify the PR-to-Mother link and the Mother-to-repository-PR ledger link. A one-sided link is **not** a completed bridge.

### Generation order — no skipping

1. **PARENT PR:** the first bridge into an eligible new repository.
2. **CHILD PR:** only after its direct Parent PR has been recorded in Mother #682; open in another distinct eligible repository and link both Mother and direct Parent.
3. **GRANDCHILD PR:** only after its direct Child Parent is recorded in Mother #682; link both Mother and direct Parent.
4. **Next generations:** repeat the same immediate-parent-first rule. Never jump a generation. A GitHub PR that is not yet recorded in Mother cannot serve as the next generation's parent.

The repository PR description is the outward link; the Mother ledger's exact PR URL is the return link. Together they enable navigation both ways. This is a navigation/traceability bridge, not a Git branch, code/API dependency or proof of runtime integration. GitHub notifications remain subject to user settings.


## Owner PR Staircase contract — 2026-12-25

Every PR must advance through these five evidence-gated stages in order:

1. **PR OPENED** — a real scoped PR exists; record its URL.
2. **REVIEW** — inspect the complete diff for correctness, scope, security, duplication and repository rules; record findings and fixes.
3. **TEST** — run applicable tests and required checks; record exact PASS/FAIL evidence, head SHA and workflow/test references. If not run, mark NOT_TESTED.
4. **ELIGIBLE FOR OWNER APPROVAL** — allowed only after review is complete and tests/checks have PASS evidence. Record the evidence, then stop and wait for the Owner.
5. **MERGE** — only the human Owner may approve and merge; record merge SHA and post-merge read-back.

### Non-negotiable gates
- Never skip or reorder a stage. Mother #682 records every PR's current stage, review/test status, evidence, blocker and next action.
- No test evidence means **NOT ELIGIBLE**. A queued workflow, open/mergeable PR or successful file write is not a test PASS.
- Review/test FAIL returns the PR for correction; after fixing, repeat review and tests before advancing.
- The assistant stops at Stage 4. Stage 5 belongs exclusively to the Owner; no assistant merge.
- This is a process contract, not evidence that any particular PR has passed review or tests.


## Owner Unified Bridge+Setu contract — 2026-12-25

**Bridge + Setu are ONE structure, not two separate systems.** Bridge means the passage from one repository to another and back; Setu means the structural design of that same passage.

A complete **BRIDGE_SETU_COMPLETE** requires all three structural elements together:

1. **Pillar / খুঁটি:** the permanent Mother ledger anchor, [TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE#682](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/682).
2. **Generation steps / ধাপ:** sequential PARENT → CHILD → GRANDCHILD PR lineage. Each immediate Parent must already be recorded in Mother #682 before the next generation begins; never skip a generation.
3. **Two ends / দুই মুখ:** outward link from the new repository PR description to Mother #682, and the reciprocal Mother ledger link back to that exact repository PR.

### Completion and incomplete-state rules
- All three elements are mandatory; one-sided links are not complete.
- If any element is missing, record **INCOMPLETE** in Mother #682 and name exactly what is missing: Mother pillar, generation/parent lineage, repository-to-Mother link, or Mother-to-repository return link.
- Record repository, task ID, exact PR number/URL, generation, direct Parent, both link-verification states, bridge/setu state, missing element(s), and review/test evidence.
- Do not create separate Bridge and Setu contracts, registries, statuses or duplicate systems. There is one passage and one structural record.

This is a navigation, lineage and traceability structure only; it does not create Git branch ancestry, code/API/runtime integration, deployment or guaranteed notifications.

## Owner Unified Spider Web LOOP contract — 2026-12-25

**Bridge + Staircase + Web + Loop are one integrated process, not four unrelated projects and not separate Bridge/Setu systems.** Every new repository must pass all four steps. PR creation or links alone do not complete onboarding.

1. **🌉 BRIDGE — open the passage.** Select a distinct eligible repository after checking identity, visibility, permissions, instructions, licence, existing work and First-Step Gates. Make one bounded, real, reviewable change and open a PR in that repository's permitted base branch. The PR links Mother #682; Child/later PRs also link their direct Parent PR.
2. **🪜 STAIRCASE — mature the PR.** Advance in order: PR OPENED → REVIEW → TEST → ELIGIBLE FOR OWNER APPROVAL → OWNER-APPROVED MERGE. Review the complete diff and record findings. Run applicable tests/checks and record exact PASS/FAIL evidence, head SHA and workflow/test references. Only completed review plus PASS evidence permits Stage 4. NOT_TESTED is not PASS. A failure returns to correction and repeat review/test. Stop at Stage 4; Stage 5 merge is Owner-only.
3. **🕸️ WEB — tie both ends.** Verify the outward link from the repository PR to Mother #682 and the return link from Mother #682 to that exact repository PR. Record repository, task, PR number/URL, generation, direct Parent, both link checks, Staircase stage, review/test evidence, blocker and next action in Mother. One-sided links are incomplete.
4. **🔁 LOOP — proceed from the recorded repository.** Only a repository whose exact PR and immediate Parent lineage are recorded in Mother can serve as the next generation's Parent. Continue into a distinct eligible repository and repeat all four steps. Never skip Parent → Child → Grandchild. Finish the manual cycle after the Mother ledger and remaining eligible count are recorded; start another cycle only when Owner says `CONTINUE`. Stop and report LOOP COMPLETE when no eligible unonboarded repositories remain.

### Onboarding gate and incomplete states

- **ONBOARDED** only when a real scoped PR exists, it has reached **ELIGIBLE FOR OWNER APPROVAL** with review complete and tests/checks PASS evidence, both link directions are verified, and required immediate Parent/generation lineage is recorded.
- If any requirement is missing, mark **INCOMPLETE** and name the exact missing step, link, lineage or evidence. If a repository is blocked, mark **BLOCKED**, state the reason and resolution required, and continue independent eligible repositories in the batch.
- PR OPENED alone, a link-only change, queued workflow, mergeable flag or NOT_TESTED evidence never qualifies as ONBOARDED.
- Every PR must contain real work; no empty, duplicate, artificial or count-only PRs.
- GPU STYLE remains the batch scheduling policy: up to 15 verified eligible repositories, independent work may be parallel/interleaved, blockers are isolated, and one combined batch report is produced. This does not guarantee simultaneous API execution or GPU hardware use.
- Mother PR #682 remains OPEN / NEVER MERGE / NEVER CLOSE. Merge of repository PRs is Owner-only. No automatic repeat, background worker or autonomous infinite loop is implied.

**Truth boundary:** cross-repository PR references are navigation and traceability only; they do not create Git branch ancestry, code/API/runtime dependencies, technical integration, deployment or guaranteed notifications.


## Owner concise Spider Web LOOP — updated 2026-12-25

**🌉 Bridge = রাস্তা. 🕸️ Web = Mother #682-এর মানচিত্র. 🔁 Loop = একই ধাপ আবার চালানো.** This is the Owner's canonical concise loop definition; it replaces the previous five-step cycle description. Bridge, Web and Loop are one operating flow.

### One loop = four actions

1. **🕸️ জাল দেখো — INSPECT.** Read Mother PR #682 and the Mother Task Pool. Identify the remaining eligible, unonboarded repositories from the latest verified inventory and ledger.
2. **🌉 ব্রীজ বানাও — BUILD.** In one remaining eligible repository, make a real bounded change and open a PR. Verify both ends: repository PR → Mother #682, and Mother #682 → that exact repository PR. Child/later generations must also link their direct Parent PR.
3. **🕸️ জালে বাঁধো — RECORD.** Write the exact repository, task, PR number/URL, generation, direct Parent, both link checks, current Staircase stage, review/test evidence, blocker and next action into Mother #682. Reconcile the verified remaining-repository count.
4. **🔁 CONTINUE — RESTART.** Stop after one loop. Only when Owner says `CONTINUE`, restart from Step 1 by rereading Mother #682 and the current remaining inventory.

### Growth, count and stop rules

- Every loop must add a real, recorded bridge to the Web; no road may be opened and left out of the map.
- Do not inspect the map and sit idle when verified eligible work can proceed.
- The remaining count decreases **only** when the repository meets the full **ONBOARDED** gate: real scoped PR, completed review, applicable tests/checks PASS evidence, both links verified, and immediate Parent/generation lineage recorded. An opened PR with missing gates is **INCOMPLETE** and does not reduce the count.
- Keep the PR Staircase in order: PR OPENED → REVIEW → TEST → ELIGIBLE FOR OWNER APPROVAL → OWNER-APPROVED MERGE. The assistant stops at Stage 4; merge is Owner-only.
- If no eligible unonboarded repositories remain (verified count = 0), stop and report **LOOP COMPLETE** with inventory evidence.
- No automatic repeat: the next loop requires the Owner's exact command `CONTINUE`. Mother PR #682 remains OPEN / NEVER MERGE / NEVER CLOSE.

**Truth boundary:** cross-repository PR links provide navigation/traceability, not Git branch ancestry, code/API/runtime integration, deployment or guaranteed notifications. The loop is manually promoted, not an autonomous background worker.


## Master GitHub Architecture Blueprint — imported to Mother #682

**Canonical architecture:** [TRTT-VOYAGE/TheRules — MASTER-SPIDER-WEB-GUP-GITOPS-BLUEPRINT.md](https://github.com/TRTT-VOYAGE/TheRules/blob/main/docs/architecture/MASTER-SPIDER-WEB-GUP-GITOPS-BLUEPRINT.md)  
**Approval record:** [TheRules PR #220](https://github.com/TRTT-VOYAGE/TheRules/pull/220) — merged; approval merge SHA `b791aabc9733b4d1c96f54c5b9594a73a92600ed).  
**Mother #682 snapshot:** [local blueprint copy](../loop-boss/architecture/MASTER-SPIDER-WEB-GUP-GITOPS-BLUEPRINT.md) and [architecture diagram](../loop-boss/architecture/assets/master-spider-web-gup-blueprint.svg).

The approved master blueprint is copied into this Mother PR as a reference snapshot. **TheRules remains the canonical source**; the Mother copy is for central orchestration and evidence traceability.

### GitHub architecture layers

1. **Owner control plane:** ABU TAHER owns goals, scope, authorization and final authority.
2. **DIAMOND KING:** authorized AI engineering coordination—planning, routing, implementation assistance, validation and reporting.
3. **GUP:** proposed logical scheduler / Master Controller coordination layer.
4. **Spider Web Trigger Registry:** logical Trigger nodes and explicitly typed coordination/dependency edges, each with identity, owner, state and evidence.
5. **GitHub evidence channel:** focused PRs, reviewed changes, exact-head checks, human reviews and auditable read-back.
6. **GitOps + Coordinated Batch:** bounded work items, one focused task per repository PR, ordered gates, controlled promotion and recovery.
7. **Evidence gates:** namespace integrity, controller coverage, determinism, distribution, failure behavior, idempotency, registry integrity, evidence, load/recovery and security.

### Do not confuse the two Spider Web maps

- **Repository Spider Web:** the public repository portfolio and its PR-reference/Parent–Child lineage graph, recorded in Mother #682. It is not a one-million-repository target.
- **Trigger Spider Web + GUP:** the separate logical namespace `20 × 10 × 10 × 500 = 1,000,000` Trigger slots, coordinated by a proposed 200–500 Master Controller design. A logical slot is not a GitHub PR, active worker, live execution or measured throughput.
- **15-repository team topology:** a separate bounded engineering work-team design; it is not the same count or scope as the 104-public-repository portfolio inventory.

### Governance precedence for this Mother PR

The current Mother #682 **four-step LOOP** and **PR Staircase** remain the active execution contract. If historical wording in the imported blueprint differs, the current Mother contract prevails unless the Owner explicitly changes it. In particular, this Mother PR's current Stage 5 merge rule remains **Owner-only**. Importing the blueprint does not authorize runtime dispatch, deployment, production activation, private-data disclosure or technical/API integration.

### Evidence status

The architecture document is **APPROVED / MERGED** in TheRules PR #220. This does **not** mean the GUP runtime, 1M logical namespace execution, 200/500 controller capacity, shard integrity, load/recovery or production readiness are implemented or tested. Those remain separate evidence gates; report them as NOT TESTED / BLOCKED / NOT VERIFIED until reproducible proof exists.
