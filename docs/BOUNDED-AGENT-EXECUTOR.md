# T-47 — Bounded Agent Executor Contract

**Programme:** DR-TRTT-OPS-001  
**Component:** DR-DK SOVEREIGN AI OS / AI Runtime  
**Registry key:** `bounded-agent-executor`  
**Status:** Deterministic local simulation engine implemented; real execution disabled.

## Purpose

Establish a bounded consumer boundary for T-44 proposed plans and T-45 validation. The current T-47 implementation is intentionally a **simulation-only executor shell**: it validates a plan, enforces a finite step budget, rejects unresolved blockers and emits a deterministic trace. It does not perform the work described by plan steps.

## Contract

`simulate_plan(plan, expected_request=None, max_steps=50)`:

1. Validates the supplied plan using T-45, optionally binding it to the original request.
2. Rejects invalid plans, plans with unresolved blockers, invalid budgets and plans exceeding the caller's step budget.
3. Accepts only an integer budget from 1 through 50; booleans are not accepted as integers.
4. Emits a deterministic simulation trace in plan order. Every step state is `simulated`, not completed or executed.
5. Returns stable reason codes without echoing rejected plan content.

## Non-negotiable safety invariants

Every report sets:
- `side_effects_performed=false`
- `tool_calls_performed=0`
- `execution_permitted=false`

There are no callbacks, user-supplied handlers, plugins, shell commands, provider clients, connector calls, filesystem access, network access, GitHub access, secret access, background jobs or dynamic code execution. No step is marked executed/completed. A simulation report is not evidence that a task was performed.

## Release boundary

This implementation does not activate an agent runtime. Real execution requires a separate security-reviewed implementation with authenticated identity, authoritative owner approval, T-46 policy enforcement, exact argument binding, per-action authorization, resource/time limits, cancellation, idempotency, audit evidence and independent release approval. T-45 validation and T-46 policy eligibility are not permission tokens.

## Tests

Automated tests cover T-45 integration, deterministic output, exact request binding, invalid plans, unresolved blockers, execution escalation, step-budget bounds, malformed budget types, non-echoing diagnostics and the no-side-effect/no-tool-call invariants.
