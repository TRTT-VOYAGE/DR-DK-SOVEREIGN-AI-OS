# Control Plane — Part 02

Accept and validate a task envelope, resolve the authorized target, route to GUP and maintain explicit lifecycle state. Coordinates work; does not silently execute external actions.

Required: unique request/idempotency IDs, requester, authorization reference, exact repository/base branch, task type, allowed paths, acceptance criteria, approval level and source references.

Lifecycle: `RECEIVED → VALIDATING → AUTHORIZED → PLANNED → BUILDING → CHECKING → VERIFIED → OWNER_REVIEW → CLOSED`. Interrupt states: `REJECTED`, `BLOCKED`, `HOLD`, `CANCELLED`. Missing authorization or ambiguous identity means HOLD.

No background execution, silent fan-out, merge, deployment or publication authority.
