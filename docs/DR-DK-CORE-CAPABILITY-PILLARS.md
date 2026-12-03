# DR-DK OS — Three Core Capability Pillars

**Status:** Owner-approved architecture baseline; implementation is staged and must be evidenced separately.  
**Owner:** DR-DK / TRTT-VOYAGE  
**Canonical programme:** DK-100 trigger registry

DR-DK must become an operating system that can retain governed context, perform authorized repository work, and show its activity in one owner-facing control surface. These are three cross-cutting capabilities, not claims that the current runtime already provides them end to end.

## 1. Memory OS — retain context and never silently lose history

### Required behaviour
- Keep canonical, append-only project memory in the governed repository.
- Preserve owner rules, decisions, task briefs, trigger IDs, completed steps, branch/commit/PR references, test results, approvals, blockers and next action.
- Use stable task IDs and idempotency keys so retries do not duplicate work.
- Retrieve relevant memory before starting a continuing task; reconcile against live GitHub state rather than trusting stale notes.
- Version schemas and validate records. Keep provenance and timestamps.
- Distinguish GitHub project memory, durable task/event state, and ChatGPT conversation/memory. One does not prove that another was updated.
- Never store credentials, access tokens, private keys or secret values in memory. Store only approved secret names/references where necessary.
- Support export, integrity checks, backup/recovery and owner-controlled correction without silently rewriting history.

### Acceptance evidence
- A task can be resumed from its stable ID after a fresh session using its durable record and canonical memory.
- A repeated event is deduplicated.
- A memory append preserves previous bytes/history and is read back from the target branch.
- Record validation rejects missing identity, invalid lifecycle state, secret-shaped values and unauthorized repository/path scope.
- A recovery test can restore a verified snapshot and report its source/checksum.

### Existing building blocks (not yet a complete Memory OS)
- `Diamond King/memory/trtt_memory_log.md` and `Diamond King/trttmagic.html` are canonical append-only memory destinations.
- `schemas/kings-trigger-task-state.schema.json`, `scripts/validate_kings_trigger_state.py` and the durable task-state contract define a task record.
- Agent Bridge event/task-store adapters provide staged persistence building blocks; their presence alone does not prove deployed durable operation.

## 2. Write Power — authorized execution, not read-only reporting

### Required behaviour
- Support scoped create/update operations in owner-authorized TRTT-VOYAGE repositories.
- Inspect the target branch, file contents, repository rules and existing PRs before editing.
- Use feature branches and Git Data API commit/tree/ref operations with expected-head checks; read back the exact branch and commit.
- Run relevant tests, validate changed files and produce a truthful evidence receipt.
- Open or update a PR for owner review. Keep main protected; no direct main writes, force-pushes, protection bypasses or silent merges.
- Use least-privilege permissions and allowlisted repositories/paths. Treat forks and external repositories as read-only unless separately authorized.
- Make retries idempotent and stop on stale-head conflicts, permission errors, failed checks or ambiguous scope.
- Require explicit scoped approval for merge, deployment, destructive changes, secret/account/security/DNS changes, billing and external publication.

### Acceptance evidence
- A test fixture proves a permitted feature-branch write succeeds and read-back matches the intended bytes.
- Negative tests prove writes to main, unallowlisted repositories/paths and protected operations are rejected.
- Stale expected-head updates fail without overwriting newer work.
- A complete task receipt links task ID, repository, branch, commit, PR, checks and approval evidence.
- A PR is not reported as merged until GitHub confirms the merge commit.

### Existing building blocks (not yet universal write autonomy)
- GitHub Git Data API integration and scoped Agent Bridge write-client code.
- Feature-branch/PR workflows and the DK-100 execution worker.
- Current trigger control panel is described as a read-only contract router; its successful routing receipt is not proof of domain execution.

## 3. Command Dashboard — one owner-facing operational view

### Required behaviour
Present one mobile-first view of:
- Current verified trigger count from the canonical registry, separating main-merged work from branch/PR proposals.
- Active, queued, running, completed, failed, blocked and not-tested task states.
- Current task ID, trigger, short objective, repository, branch and latest commit.
- Latest test/check results and evidence links.
- Open PRs, review/merge gates, owner approvals needed and explicit blockers.
- Memory last-append/read-back status and last successful integrity check.
- Write operations with repository/path scope and before/after evidence.
- Runtime health and deployment status with freshness timestamps; distinguish CI-local probes from real production probes.
- A clear activity timeline and next owner action.

### Safety and truth rules
- Read from canonical registry, durable task/event records and GitHub PR/Actions evidence; do not invent status.
- Show data freshness and source for each status.
- Never display secret values or private task payloads to unauthorized viewers.
- Do not label queued/routed as running, CI-local as production healthy, PR-open as merged, or untested as passed.
- Dashboard controls may submit an owner-authorized trigger, but the UI click alone is not task completion.

### Acceptance evidence
- Mobile and desktop layouts show the same canonical task state.
- A seeded test dataset renders every lifecycle state and approval blocker correctly.
- Registry count, PR state and Actions checks reconcile against their source records.
- Stale or unavailable sources are visibly marked, not silently cached as current.
- Accessibility, keyboard navigation and read-only viewer permissions are tested.

## DK-100 mapping

The pillars reuse the existing 100-trigger programme rather than creating duplicate trigger IDs.

| Pillar | Relevant existing trigger IDs | Main responsibility |
|---|---:|---|
| Memory OS | 32–40, 83–90 | Retrieval, provenance, append-only memory, audit and recovery |
| Write Power | 46–48, 55–60 | Authorization, bounded execution, scoped writes, PR and merge gates |
| Command Dashboard | 11–20, 98 | Counting, routing, task visibility and operational overview |

These mappings are architectural groupings only. They do not activate or mark any planned trigger implemented. Every trigger remains subject to the canonical registry and its own acceptance tests.

## Delivery sequence

1. **Memory foundation:** validate task-state and event records, append/read-back both canonical memory files, add resume/idempotency and integrity checks.
2. **Write foundation:** prove one allowlisted feature-branch write with negative permission tests, read-back, CI and owner-reviewed PR.
3. **Dashboard foundation:** build a read-only mobile-first view backed by registry, task records, PRs and Actions evidence.
4. **Integration:** connect the dashboard to the authorized write path and memory/task store only after each component's contract tests pass.
5. **Operational proof:** separately test deployed runtime, production health, persistence, recovery and permissions. Never infer production readiness from local tests.

## Current verified boundary (2026-12-03)

- DK-001 is the only trigger recorded as implemented on main at the time this document was authored.
- PR #236 proposes DK-002 CI-local ingress health contract testing; it is open and unmerged. Its runner uses in-memory bindings and explicitly does not probe a deployed Cloudflare endpoint.
- The existing Trigger Console is a local draft UI; its README states that drafts are not persisted by the page and it does not call GitHub or dispatch Actions itself.
- Therefore, Memory OS, Write Power and the unified Command Dashboard are approved architecture priorities, not yet complete end-to-end capabilities.
