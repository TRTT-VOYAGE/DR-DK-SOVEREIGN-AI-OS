# DR-DK SOVEREIGN AI OS — KING'S Trigger System Design v1

**Project:** DR-TRTT-OPS-001  
**System:** DR-DK SOVEREIGN AI OS 👑💎  
**Human system owner / final authority:** DIAMOND RAJA (ABU TAHER)  
**AI execution agent:** DIAMOND KING  
**Scope for this design task:** GitHub and the OS-AI repository only  
**Status:** Design proposal; runtime implementation and autonomous agent wake-up are NOT VERIFIED.

## 1. Purpose

Build a low-interruption, GitHub-centred work system in which the owner gives one clear task brief, DIAMOND KING plans and executes the bounded work using available tools, and the owner only needs to return at meaningful checkpoints—especially when a next-step trigger, merge, or protected approval is required.

The trigger system exists to reduce repeated explanations and phone interactions. It is not a mechanism to remove the owner's authority or bypass GitHub controls.

## 2. Reuse existing OS-AI architecture

This design extends existing assets; it does not create a second OS or replace the established six-trigger roadmap and 100-trigger blueprint.

Existing assets inspected on `main`:
- `docs/DR-DK-SIX-TRIGGER-ROADMAP.md`
- `docs/DR-DK-100-TRIGGER-ARCHITECTURE.md`
- `docs/TRTT-OWNER-ONLY-TRIGGER-OPERATING-MODE.md`
- `.github/workflows/trtt-sovereign-trigger.yml`
- `docs/DR-DK-GOVERNANCE-CORE-CONTRACTS-V1.md`
- `Diamond King/memory/trtt_memory_log.md`
- `Diamond King/trttmagic.html`

The current Sovereign Trigger Console is a manual GitHub Actions workflow. It validates a command and creates a durable GitHub issue queue record; it can inspect PR metadata for selected commands. Its own documentation correctly states that it does **not** wake ChatGPT, execute AI reasoning, write project code, or merge a PR.

## 3. Roles and authority

| Role | Responsibility | Explicit boundary |
|---|---|---|
| DIAMOND RAJA (KING) | System owner, vision, task brief, priority, review, merge and protected approvals | Remains the human owner and final authority |
| DIAMOND KING | AI execution agent: inspect, plan, code, test, repair, document and prepare PRs | Not the GitHub account owner; cannot claim ownership or bypass controls |
| DR-DK OS-AI | Orchestration/control plane: contracts, task state, evidence, routing and memory | A control plane, not proof of a continuously running agent |
| GitHub | Source of truth for branches, commits, issues, PRs, Actions and audit trail | GitHub permissions, protections, quotas and runner limits remain authoritative |

## 4. Target architecture

1. **Command intake:** one owner brief becomes one bounded task envelope.
2. **Policy gate:** validate TRTT-VOYAGE repository scope, allowed paths, risk tier, prerequisites and approval requirements.
3. **Planner:** decompose the task into coherent work packages and acceptance criteria; avoid unnecessary micro-questions.
4. **Execution:** use a task-specific `feature/*` branch and connector-supported GitHub writes; no direct default-branch writes.
5. **Verification:** run relevant tests, inspect diffs, read back every changed file and record unrun checks honestly.
6. **Checkpoint store:** persist task state and evidence in GitHub (issue/PR plus append-only memory; structured state file may be introduced in a later implementation PR).
7. **Next-step trigger:** present one clear next action only when the previous checkpoint is durable and a further action is ready.
8. **Delivery gate:** create/update a PR with scope, changed files, commit, tests, limitations and owner approval boundary; stop for owner review/merge.
9. **Release gate:** deployment, external publishing, destructive changes, account/security/DNS changes and other protected operations remain separately owner-approved.

## 5. Task lifecycle and Counting Trigger contract

A task must have a stable identifier and a single source of truth. Proposed fields:

- `task_id`: stable unique identifier.
- `title` and `owner_brief`: original intent, preserved without reinterpretation.
- `scope`: exact TRTT-VOYAGE repository and permitted paths.
- `macro_stage` and `trigger_id`: link to the six-stage and 100-trigger plans where relevant.
- `status`: one of `proposed`, `queued`, `in_progress`, `checkpoint_pending`, `waiting_for_owner`, `blocked`, `pr_open`, `completed`, `cancelled`.
- `branch`, `head_sha`, `commit_urls`, `pr_url`: verified GitHub evidence.
- `completed_steps`, `next_step`, `acceptance_checks`: resumable progress.
- `risk_tier`, `required_approval`, `approval_evidence`: action-specific governance.
- `updated_at`, `last_verified_at`, `idempotency_key`: safe continuation and duplicate prevention.

### Trigger behavior

- **START:** accept one task brief, inspect context and create the durable task record.
- **CONTINUE / NEXT STEP:** reload the latest task record, verify branch and head SHA, inspect the last checkpoint, then execute only the next unfinished bounded step.
- **VERIFY:** read-only refresh of the specified task/PR and its checks.
- **OWNER REVIEW:** prepare the PR handoff; do not merge.
- **APPROVE RELEASE:** only for the exact resource and action explicitly approved by the owner; GitHub protections still apply.
- **CANCEL:** stop the task without deleting its audit history.

A trigger is a resume instruction, not a magic background wake-up. Repeated delivery of the same trigger must not duplicate commits, issues, releases or external side effects. Before a retry, inspect the existing task ID, issue, branch, head SHA and latest workflow run.

## 6. Checkpoint and owner-notification rules

A checkpoint is created after a coherent unit of work—not after every tiny edit. It must include:
- what changed and why;
- exact repository, branch, commit and PR (if created);
- tests run and results;
- tests not run;
- known limitations and blockers;
- one next action, or a clear statement that owner action is required.

The next-step prompt should be short and actionable, for example:

`NEXT STEP — Resume task <task_id> from the latest verified checkpoint. Re-check the branch head and existing PR before making changes. Continue only the next unfinished step in the approved scope.`

No arbitrary timer or countdown is assumed. A reminder can notify the owner, but it does not imply that ChatGPT has been running in the background.

## 7. Runtime reality and the Agent Bridge boundary

GitHub Actions can run bounded automation in response to `workflow_dispatch`, pushes or other configured events. GitHub Issues can hold durable queue records. Neither capability by itself starts a ChatGPT conversation or wakes the DIAMOND KING model.

True button-to-agent execution requires a separately authorized and tested Agent Bridge/runtime that:
- receives an authenticated task event;
- retrieves the task state and approved repository scope;
- invokes an available model/agent runtime;
- uses narrowly scoped GitHub credentials;
- writes only to the approved feature branch;
- reports results and checkpoints back to GitHub;
- enforces timeout, retry, rate-limit and idempotency rules.

Until an end-to-end bridge test proves this behavior, report automatic AI wake-up/execution as **NOT VERIFIED / BLOCKED**. The current workflow remains a queue/inspection console, not an autonomous worker. Do not claim that DIAMOND KING can work continuously between user interactions unless an actual runtime is running and evidenced.

## 8. GitHub-only implementation boundary

For the current programme:
- Build and document the trigger system inside `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`.
- Use feature branches and PRs; never write directly to `main`.
- Keep memory append-only and read back both canonical memory files.
- Do not start Racing product updates until the trigger foundation is reviewed and the owner explicitly starts that separate task.
- Do not execute GitLab backup, Blogger drafting/live publishing, Telegram delivery, production deployment or unrelated repository work.
- Never store secret values; refer to secret names only.
- Do not merge PRs on behalf of the owner.

## 9. Phased implementation plan

| Phase | Deliverable | Exit evidence |
|---|---|---|
| 0 — Design baseline | This architecture, role contract, task lifecycle, trigger semantics and acceptance criteria | Owner-reviewed PR; read-back |
| 1 — Durable task state | Versioned task record schema, example records, validator and migration rules | Unit tests; invalid-state rejection; read-back |
| 2 — Counting Trigger UI | One-task intake and one contextual NEXT STEP action linked to task ID/checkpoint | Mobile/desktop UI tests; duplicate-trigger test |
| 3 — GitHub queue integration | Issue/Actions workflow that creates and updates idempotent task/checkpoint records | Workflow tests; permissions audit; queue replay test |
| 4 — Agent Bridge proof | Authenticated bounded runtime that resumes one approved task and commits only to its feature branch | End-to-end test from trigger to verified PR; security review |
| 5 — Operational readiness | Failure recovery, timeout/retry, monitoring, audit reconciliation and owner runbook | Recovery drill; permission review; owner acceptance |

Each phase is a separate bounded build task and PR unless a coherent set of files in the same repository is better delivered together. Do not silently jump phases.

## 10. Acceptance criteria

The system is not ready to be called operational until all applicable checks pass:

1. One owner brief creates exactly one stable task record.
2. Task state survives a new conversation/session through GitHub evidence.
3. NEXT STEP resumes from the latest verified checkpoint without asking the owner to repeat the brief.
4. Repeated triggers are idempotent and do not duplicate work.
5. The agent checks the current branch head before writing and refuses stale/conflicting state.
6. Every source change is on a task-specific feature branch and delivered by PR.
7. Test results, read-back, blockers and limitations are visible.
8. Owner-only actions remain gated; no merge or production release occurs without approval.
9. The UI clearly distinguishes queued, running, checkpoint-ready, blocked and completed states.
10. A tested Agent Bridge is required before claiming that a GitHub button automatically starts AI execution.

## 11. Current verified state and next work

- Design baseline PR #81 is merged.
- Phase 1 durable task-state contract is merged through PR #85; merge commit `46e7bd74fd520ed26e1075d00bc81b9b30ad3ab2`.
- Phase 1 merge-verification memory is merged through PR #86; merge commit `c0c4680e505e8e016633149dae5b8ca62438c96d`.
- Phase 2 Counting Trigger Console is implemented on a feature branch as a static, mobile-first local UI. It reuses the Phase 1 task-state shape, creates one local task draft, records a local checkpoint, and generates a task-ID-linked NEXT STEP prompt.
- The existing Diamond Brain chat UI and existing GitHub Actions trigger workflow are preserved; the new console is a separate app under `apps/kings-trigger-console/`.
- Phase 2 does not persist tasks to GitHub or invoke Actions. The existing workflow remains the durable queue mechanism. Phase 3 will add idempotent queue/state integration.
- Automatic ChatGPT wake-up/Agent Bridge remains NOT VERIFIED and is not implied by this UI.
- No Racing work, GitLab backup, Blogger, Telegram, production deployment or secret access is included.

**Status vocabulary:** PASS only with read-back and evidence; otherwise NOT TESTED, NOT VERIFIED or BLOCKED.  
**Next:** Review Phase 2 UI on its feature branch, run CI and manual mobile/desktop acceptance, then open an owner-review PR.  


## Phase 3 — GitHub Queue and Durable Task State Integration

- The Sovereign Trigger workflow now has explicit `QUEUE_TASK`, `APPEND_CHECKPOINT` and `VERIFY_TASK` commands while preserving the legacy trigger and PR-inspection commands.
- `QUEUE_TASK` validates a stable task ID and Phase 1-compatible fields, searches all repository issues for the idempotency key, and returns the existing issue instead of creating a duplicate.
- A new queue issue stores the complete versioned JSON task-state snapshot in a bounded marker block. Checkpoint events are appended as comments with deterministic event IDs; retrying the same checkpoint does not append another event.
- `VERIFY_TASK` checks the task ID against the issue snapshot and reports the append-only event count.
- The Counting Console prepares copyable workflow inputs but does not store a GitHub token, call the API or dispatch Actions. The owner still submits the workflow manually.
- This integration persists task state in GitHub Issues; it does not create an Agent Bridge, invoke ChatGPT, run background AI work or grant merge/deployment authority.
- Phase 3 manual GitHub Actions dispatch and end-to-end UI/device acceptance must be verified separately before operational readiness is claimed.
