# GUP — Shared Planning & Preflight Engine

**Part:** 05  
**Role:** Shared planner and preflight gate—not a seventh Hub, repository owner, permission authority or executor.

GUP converts one accepted task request into **one bounded plan for one eligible canonical repository and one owning Hub**. It receives one evidence-backed Spider Web candidate, performs the preflight gates, and returns a proposal to LOOP BOSS.

## Operating sequence

1. **INTAKE** — record task ID, authorization reference and one candidate.
2. **AUTHORITY GATE** — verify the authorization covers this task, repository and bounded session.
3. **IDENTITY & SCOPE GATE** — resolve one canonical repository, one owning Hub and permitted scope.
4. **REPOSITORY PREFLIGHT** — inspect repository instructions, public/eligible status, licence, provenance, dependencies, open PRs/issues, base branch and exact base SHA.
5. **PLAN DESIGN** — define minimal allowed paths, purpose, acceptance criteria, expected checks and stop conditions.
6. **LOOP BOSS ACCEPTANCE** — return the plan; LOOP BOSS independently accepts or HOLDs the task envelope.
7. **TRTT LOOP HANDOFF** — execution may begin only after LOOP BOSS acceptance.
8. **EVIDENCE RETURN** — record exact-head results; never infer completion.

## Structure

- `contract.json` — role, dependencies, lifecycle, hand-offs and authority limits.
- `lifecycle/state-machine.json` — explicit states and permitted transitions.
- `schemas/gup-task-plan.schema.json` — bounded single-repository plan contract.
- `schemas/preflight-evidence.schema.json` — evidence and status vocabulary.
- `policies/gup-policy.json` — required gates, forbidden actions and HOLD conditions.
- `examples/task-plan.example.json` — synthetic fixture only.
- `validation/validate_gup.py` — offline contract validator.
- `../tests/test_gup.py` — deterministic tests.

## Mandatory preflight

Authorization; canonical repository identity; owning Hub; public eligibility; permanent exclusions; repository instructions; licence/provenance; dependencies; duplicate PR/issue scan; base branch and exact base SHA; allowed paths; acceptance criteria; expected checks; stop conditions.

## HOLD / STOP

Unknown or conflicting identity, missing authority, excluded/private/unverified target, stale evidence, duplicate work, unknown licence/provenance, unresolved dependency, missing exact base SHA or unbounded scope => HOLD/BLOCKED. Discovery remains HOLD until ABU TAHER resolves its canonical repository discrepancy.

## Boundaries

- One task, one repository, one owning Hub, one Child PR plan.
- No direct default-branch write, force-push, branch deletion, self-approval or assistant merge.
- No routine security/Mother PR, background dispatch, infinite retry, silent fan-out or automatic permission renewal.
- No implied cross-Hub data access.
- ABU TAHER retains final authority; GUP cannot authorize TRTT LOOP itself.

**Status:** STRUCTURED DESIGN + OFFLINE VALIDATOR. Runtime dispatch, cross-repository writes and production readiness are NOT IMPLEMENTED / NOT CLAIMED.

## Responsibility allocation

See [responsibility-allocation.md](responsibility-allocation.md) and [responsibility-allocation.json](responsibility-allocation.json) for the nine logical GUP responsibility seats, RACI, hand-off contract, decision boundaries and escalation rules. These are documented roles, not named human appointments or live agents. GUP cannot authorize, self-accept, dispatch directly or merge.
