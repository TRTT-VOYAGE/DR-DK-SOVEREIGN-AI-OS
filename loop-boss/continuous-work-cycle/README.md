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


## Evidence-gated PR chain validator

One PR may advance through a variable number of ordered checkpoints. Multiple Bridge and Stair stages belong to the same PR; internal stages do not require artificial extra PRs.

`FIRST_STEP_GATE → BRIDGE[1…N] → STAIR[1…N] → SPIDER_WEB → QUALITY_MERGE_GATE → MERGE → DEFAULT_BRANCH_READBACK → LOOP_HANDOFF`

- Every PASS stage requires an evidence reference. A later stage cannot start while any predecessor is not PASS.
- Merge PASS requires a confirmed merge SHA. Default-branch read-back PASS requires the exact same SHA.
- Loop handoff requires a distinct next-task proposal that points to the completed PR URL and merge SHA.
- A proposed Child is not automatically authorized or opened; LOOP BOSS must independently accept its task envelope and rerun the First-Step Gate.
- A blocked chain remains recorded at its last verified stage. The validator does not erase, auto-retry, schedule or run work.

### Files

- `schemas/pr-chain.schema.json` — machine-readable chain record contract.
- `examples/pr-chain.example.json` — synthetic ten-stage example, deliberately stopped before Loop.
- `validation/validate_pr_chain.py` — deterministic offline validator.
- `../tests/test_pr_chain.py` — regression tests for ordering, variable stages, evidence, merge/read-back and lineage.

**Implementation boundary:** the validator is executable offline code, not a persistent GitHub ledger, live PR monitor, automatic Child-PR generator or always-on runtime. Those capabilities remain NOT IMPLEMENTED / NOT VERIFIED until separately built and evidenced.


## Persistent Evidence Ledger

The [append-only Evidence Ledger and Recovery Contract](PERSISTENT-EVIDENCE-LEDGER.md) defines the JSONL event model, SHA-256 integrity chain, replay protection and exact-head recovery decisions. The offline implementation is in [evidence_ledger.py](validation/evidence_ledger.py), with its [event schema](schemas/evidence-ledger-event.schema.json). This is a callable local API, not a hosted persistence service, GitHub poller or background worker.
