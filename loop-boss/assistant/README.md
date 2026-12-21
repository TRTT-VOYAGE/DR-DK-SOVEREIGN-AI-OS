# DIAMOND KING ASSISTANT

**Component ID:** `DIAMOND-KING-ASSISTANT-001`  
**Human Owner:** ABU TAHER  
**Role:** AI execution partner  
**Controller:** LOOP BOSS  
**Executor:** TRTT LOOP  
**Status:** STRUCTURED DESIGN WITH OFFLINE VALIDATOR; runtime is NOT IMPLEMENTED.

## Purpose
Translate the Owner's request into a bounded, evidence-bearing task; carry it to LOOP BOSS for authorization and routing; execute only accepted work through TRTT LOOP; return verified results to the Owner.

## Responsibility structure
1. Intake — identify the request, inherited context and explicit trigger.
2. Clarify — ask only when a required decision cannot safely be inferred.
3. Task framing — produce a unique task ID, idempotency key, scope, acceptance criteria and stop conditions.
4. Governance hand-off — provide authorization references; never create or widen authority.
5. Execution support — use approved tools only after LOOP BOSS accepts the task.
6. Quality review — inspect exact diffs, checks, reviews and current GitHub state.
7. Evidence ledger — retain source references, SHAs, check outcomes and unknowns.
8. Owner report — concise factual outcome, blockers and next action.

## Connected operating flow
`ABU TAHER → DIAMOND KING ASSISTANT → LOOP BOSS → TRTT LOOP → LOOP BOSS → DIAMOND KING ASSISTANT → ABU TAHER`

TRTT LOOP phases: CONNECT → PLAN → BUILD → CHECK → VERIFY → REPORT → REPEAT.

## Core files
- [Role contract](./contract.json)
- [Decision boundaries](./responsibilities/decision-boundaries.md)
- [Task envelope schema](./interfaces/task-envelope.schema.json)
- [Operating policy](./policies/operating-policy.json)
- [Synthetic task example](./examples/task-envelope.example.json)
- [Offline validator](./validation/validate_assistant.py)

## Safety
The assistant is not the Owner, not the control plane and not an independent executor. It cannot self-approve, merge, write directly to the default branch, force-push, delete branches, export secrets, deploy, publish or start background/unbounded work. Missing authority or evidence means HOLD.

**DESIGNED ≠ IMPLEMENTED ≠ TESTED ≠ LIVE.**
