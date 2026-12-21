# Control Plane — Part 02

Accept and validate a task envelope, resolve the authorized target, route to GUP and maintain explicit lifecycle state. Coordinates work; does not silently execute external actions.

## DIAMOND KING ASSISTANT hand-off

DIAMOND KING ASSISTANT is the AI execution partner and task-envelope producer. It receives the Owner's request, preserves the stated scope and authorization reference, and submits one bounded request to LOOP BOSS. LOOP BOSS—not the assistant—owns authorization, routing, lifecycle state and STOP/HOLD decisions. An accepted task is handed to TRTT LOOP for the seven-phase execution cycle; results return through LOOP BOSS to the assistant for evidence-based reporting to ABU TAHER.

The `♾️` symbol means one user-invoked bounded work session under TheRules. It does not start background work, create new permissions or authorize an unbounded repeat.

Required: unique request/idempotency IDs, requester, authorization reference, exact repository/base branch, task type, allowed paths, acceptance criteria, approval level and source references.

Lifecycle: `RECEIVED → VALIDATING → AUTHORIZED → PLANNED → BUILDING → CHECKING → VERIFIED → OWNER_REVIEW → CLOSED`. Interrupt states: `REJECTED`, `BLOCKED`, `HOLD`, `CANCELLED`. Missing authorization or ambiguous identity means HOLD.

No background execution, silent fan-out, merge, deployment or publication authority. See [Assistant bridge contract](../integrations/diamond-king-assistant-bridge.json).
