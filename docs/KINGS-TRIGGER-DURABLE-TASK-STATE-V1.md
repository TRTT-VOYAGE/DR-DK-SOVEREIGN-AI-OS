# KING's Trigger System — Durable Task State v1

**Repository:** TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS  
**Phase:** 1 — Durable Task State  
**Status:** Versioned contract and standard-library validator proposal; runtime persistence is not yet wired into the trigger console.

## Purpose

Define one versioned, resumable task record so a later trigger can reload the original owner brief, current status, branch/head, completed work, next action, checks and approval boundary without asking the owner to repeat the task.

## Files

- `schemas/kings-trigger-task-state.schema.json` — JSON Schema Draft 2020-12 contract.
- `examples/kings-trigger-task-state.example.json` — valid, non-secret example record.
- `scripts/validate_kings_trigger_state.py` — Python standard-library validator.
- `tests/test_kings_trigger_state.py` — negative and positive contract tests.

## State contract

Each record contains:
- Stable `task_id`, original `owner_brief`, repository, macro-stage and trigger ID.
- Explicit lifecycle status, risk tier, requested action and read/write scope.
- Optional feature branch, current head SHA, commit URLs and PR URL.
- Completed steps, one `next_step`, acceptance checks and check evidence.
- Owner approval requirement/status/evidence for protected actions.
- `idempotency_key` to prevent duplicate work on repeated trigger delivery.
- Creation/update/verification timestamps and a stop condition.

The record rejects unknown fields. Secret values are prohibited; only secret *names* may appear in separate approved configuration documentation, never task state.

## Safety invariants

- Repository must be under the verified `TRTT-VOYAGE` owner namespace.
- Any branch recorded for source changes must use `feature/*`.
- Merge, delete, force-push, production deploy, live publication, DNS/security/account, billing/payment and external distribution require explicit owner approval.
- High-risk work requires owner approval.
- An approved task must include an HTTPS approval evidence reference.
- Unknown states and unexpected properties are rejected.
- A task-state record is evidence of workflow state, not proof of a running agent or successful external action.

## Validation

Run from the repository root:

```sh
python -m py_compile scripts/validate_kings_trigger_state.py
python scripts/validate_kings_trigger_state.py
python -m unittest tests.test_kings_trigger_state -v
```

All validation uses the Python standard library. The Draft 2020-12 schema is supplied for downstream JSON Schema-aware consumers; the Python validator enforces the runtime invariants in this phase.

## Phase 2 consumer

The Counting Trigger Console under `apps/kings-trigger-console/` creates a local draft that follows this v1 record shape and links checkpoints to the stable task ID. It deliberately does not claim that a local browser draft is durable GitHub state.

## Not included in Phase 1

- No changes to the existing trigger workflow or dashboard UI.
- No GitHub issue queue state migration or runtime persistence adapter.
- No Agent Bridge, scheduler, background worker or automatic ChatGPT wake-up.
- No Racing work, GitLab backup, Blogger, Telegram or deployment.
- No merge or default-branch write.

## Exit gate

Phase 1 is ready for owner review only after schema, example, validator and tests are read back from the feature branch. CI evidence must be reported separately; unrun tests remain NOT TESTED.
