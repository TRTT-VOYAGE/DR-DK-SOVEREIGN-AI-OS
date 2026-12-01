# KING's Trigger System — Durable Task State v1

**Phase:** 1 — Durable Task State  
**Repository scope:** `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS` only  
**Schema:** `schemas/kings-trigger-task.schema.json`  
**Example:** `examples/kings-trigger-task.v1.json`

## Purpose

Persist one bounded owner brief and its verified execution checkpoint so a later NEXT STEP can resume without asking the owner to repeat the task. This is a data contract and validator; it is not a running queue worker or Agent Bridge.

## Record contract

Every record has a stable `task_id` and `idempotency_key`, the exact OS-AI repository, explicit allowed paths, current trigger/status, timestamps, risk and approval fields, completed steps, next step, acceptance checks and a checkpoint with test/read-back evidence. Branch, head SHA, commit URLs and PR URL are recorded only after GitHub confirms them.

Unknown fields are rejected. This intentionally prevents accidental addition of credential/token fields. Never put secret values, personal sensitive data or unrestricted repository scopes in a task record.

## Lifecycle

Allowed transitions are enforced by `scripts/validate_kings_trigger_state.py`:

- proposed → queued / cancelled
- queued → in_progress / blocked / cancelled
- in_progress → checkpoint_pending / waiting_for_owner / blocked / pr_open / cancelled
- checkpoint_pending → in_progress / waiting_for_owner / blocked / pr_open / cancelled
- waiting_for_owner → in_progress / pr_open / completed / cancelled
- blocked → queued / in_progress / cancelled
- pr_open → in_progress / waiting_for_owner / completed / blocked
- completed and cancelled are terminal.

A PR being open is not the same as merged or deployed. Completion must not be inferred from a PR URL alone.

## Idempotency and stale state

The `idempotency_key` is stable for the logical command. A queue integration must look up the task by task ID and idempotency key before creating another record or performing side effects. Before a continuation writes, it must compare the stored branch and head SHA with the live GitHub branch head. If they differ, stop and reconcile; never overwrite a newer owner or agent commit.

## Approval rules

Protected actions are enumerated in the record and cannot be marked `not_required`. High-risk tasks must declare at least one approval gate. An approved state requires HTTPS evidence. This schema does not authenticate the approver or grant permission; a future queue/Agent Bridge must verify the authenticated owner and exact resource-scoped approval independently. Merge remains owner-only.

## Migration policy

- v1.0 records are immutable snapshots; update by writing a new checkpoint version/event, not by erasing prior history.
- Compatible optional fields may be added only in a minor schema revision with tests and documented defaults.
- Removing/renaming fields, changing meanings, or tightening an existing field incompatibly requires a new major schema version and an explicit migration tool.
- Never silently rewrite historical records. Migration must preserve task ID, idempotency key, checkpoint sequence and audit evidence.

## Validation

Python standard library only; no package installation or paid service required.

```sh
python -m py_compile scripts/validate_kings_trigger_state.py
python scripts/validate_kings_trigger_state.py
python -m unittest tests.test_kings_trigger_state -v
```

This phase does not change the existing trigger workflow, invoke an AI runtime, schedule background work, create a task queue UI, or enable GitLab/Blogger/Telegram/Racing operations.
