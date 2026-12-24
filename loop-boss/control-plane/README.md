# Control Plane — Part 02

Accept and validate a task envelope, resolve the authorized target, route to GUP and maintain explicit lifecycle state. Coordinates work; does not silently execute external actions.

## First-Step Gate — mandatory pre-Bridge checkpoint

Every Owner-supplied, AI-selected or carried-forward task must pass the same First-Step Gate before Master Bridge planning begins. The gate checks, in order:

1. Source identity and task provenance.
2. Owner authorization and its current scope.
3. Canonical repository identity and available access.
4. Bounded repository-relative scope and allowed paths.
5. Existing branches, open PRs, unfinished work and duplicates.
6. Dependencies plus current base branch / commit freshness.
7. Privacy, security, licensing and source provenance.
8. Observable, testable acceptance criteria.
9. Test authorization and any restrictions.
10. Idempotency key and Parent/Child lineage.

Each check must have a recorded status and evidence reference. Allowed check statuses are `PASS`, `FAIL`, `BLOCKED`, `HOLD`, `NOT TESTED` and `NOT VERIFIED`.

| Overall result | Required behavior |
|---|---|
| `PASS` | All ten checks have PASS evidence; Master Bridge planning may begin. This does not grant write, merge, publish or deploy authority. |
| `FAIL` | Stop; repair the failed condition and rerun the complete gate. |
| `BLOCKED` | Stop the affected task and record the exact permission, dependency or repository blocker. |
| `HOLD` | Wait for missing evidence, clarified scope or an explicit Owner decision. No Bridge may begin. |

Decision precedence is `FAIL → BLOCKED → HOLD → PASS`. Missing, stale or unverified required evidence cannot be treated as PASS. Re-run the gate when repository, scope, authorization, base SHA, dependencies or risk materially changes.

The required progression is:

`FIRST-STEP GATE → MASTER BRIDGE → BIG BRIDGE → MEDIUM BRIDGE → SMALL BRIDGE → LADDER → SPIDER WEB → COMPOUND GROWTH → LOOP RETURN`

A failed or blocked stage cannot be skipped. A PASS only permits the next planning stage; each later write, PR, merge, publication or deployment still requires its own applicable authorization and GitHub/platform gates.

## DIAMOND KING ASSISTANT hand-off

DIAMOND KING ASSISTANT is the AI execution partner and task-envelope producer. It receives the Owner's request, preserves the stated scope and authorization reference, and submits one bounded request to LOOP BOSS. LOOP BOSS—not the assistant—owns authorization, routing, lifecycle state and STOP/HOLD decisions. An accepted task is handed to TRTT LOOP for the seven-phase execution cycle; results return through LOOP BOSS to the assistant for evidence-based reporting to ABU TAHER.

The `♾️` symbol means one user-invoked bounded work session under TheRules. It does not start background work, create new permissions or authorize an unbounded repeat.

Required: unique request/idempotency IDs, requester, authorization reference, exact repository/base branch, task type, allowed paths, acceptance criteria, approval level and source references.

Lifecycle: `RECEIVED → VALIDATING → AUTHORIZED → PLANNED → BUILDING → CHECKING → VERIFIED → OWNER_REVIEW → CLOSED`. Interrupt states: `REJECTED`, `BLOCKED`, `HOLD`, `CANCELLED`. Missing authorization or ambiguous identity means HOLD.

## Implementation boundary

The First-Step Gate is currently a machine-readable contract plus deterministic offline structure validation. This change does not claim that a live task scheduler, GitHub permission probe, automatic duplicate detector or cross-repository runtime gate has been deployed.

No background execution, silent fan-out, merge, deployment or publication authority. See [Assistant bridge contract](../integrations/diamond-king-assistant-bridge.json).
