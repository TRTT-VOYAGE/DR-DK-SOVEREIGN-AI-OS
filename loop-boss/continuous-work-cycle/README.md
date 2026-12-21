# ONE CONTINUOUS WORK CYCLE

**Engine ID:** `CONTINUOUS-WORK-CYCLE-ENGINE-001`  
**Controller:** LOOP BOSS  
**Task partner:** DIAMOND KING ASSISTANT  
**Executor:** TRTT LOOP  
**Human Owner:** ABU TAHER  
**Status:** STRUCTURED DESIGN WITH OFFLINE VALIDATOR; runtime NOT IMPLEMENTED.

## Purpose
Preserve reliable continuity between bounded work sessions. Record the last verified checkpoint, distinguish completed from pending/blocked work, prevent duplicate replay, and prepare one next-task proposal for LOOP BOSS.

## Connected flow
`ABU TAHER → DIAMOND KING ASSISTANT → LOOP BOSS → TRTT LOOP → CONTINUOUS WORK CYCLE → LOOP BOSS → DIAMOND KING ASSISTANT → ABU TAHER`

The cycle is a continuity and checkpoint layer, not a second controller or executor:
- DIAMOND KING ASSISTANT frames the task and communicates the Owner's intent.
- LOOP BOSS authorizes scope, chooses the next task and controls HOLD/STOP.
- TRTT LOOP executes one accepted task through CONNECT → PLAN → BUILD → CHECK → VERIFY → REPORT → REPEAT.
- CONTINUOUS WORK CYCLE records checkpoint evidence and prepares a next-task candidate.
- LOOP BOSS must revalidate every next task; the prior task's authorization does not roll forward automatically.

## Lifecycle
`START → EXECUTE → CHECKPOINT → VERIFY → REPORT → NEXT_TASK_READY`
At any phase, a stop condition moves the cycle to `HOLD` or `STOPPED`. A next task is a proposal only until separately accepted by LOOP BOSS.

## Durable checkpoint
Each checkpoint records task and idempotency IDs, repository and branch, exact head SHA, completed phase, evidence references, pending items, blocker, and whether a next task is merely proposed. Unknown values remain NOT VERIFIED; missing checks remain NOT TESTED.

## Recovery and duplication
- Resume only from the latest verified checkpoint and exact matching head SHA.
- If the branch head changed, evidence is stale, or task identity conflicts, HOLD.
- Never replay a completed idempotency key.
- Retry only within the TRTT LOOP bounded retry policy; no indefinite retries.
- No timers, daemons, scheduled jobs or autonomous background execution are introduced.

## Core files
- [Engine contract](./contract.json)
- [Lifecycle state machine](./lifecycle/state-machine.json)
- [Checkpoint schema](./schemas/checkpoint.schema.json)
- [Recovery policy](./policies/recovery-policy.json)
- [Synthetic checkpoint example](./examples/checkpoint.example.json)
- [Offline validator](./validation/validate_cycle.py)

**CONTINUOUS ≠ AUTONOMOUS 24/7.** This design provides continuity across explicitly invoked, bounded sessions; it does not claim persistent runtime storage or automatic execution.
