# TRTT LOOP ↔ ONE CONTINUOUS WORK CYCLE

This adapter is the formal boundary between TRTT LOOP's seven phase results and the continuity engine's checkpoint/recovery records.

## Flow
`TRTT LOOP phase result → continuity adapter → checkpoint request → checkpoint verification → LOOP BOSS reconciliation`

## Rules
- Map all seven phases: CONNECT, PLAN, BUILD, CHECK, VERIFY, REPORT and REPEAT.
- Capture task ID, idempotency key, repository, branch, exact head SHA, phase status and evidence references.
- A phase checkpoint is a record, not proof of success.
- Only a checkpoint verified against the current exact head SHA is resumable.
- Stale/missing evidence or identity mismatch returns HOLD.
- A proposed next task is not authorization. LOOP BOSS must accept a fresh task envelope.
- No live storage, background service, automatic dispatch or permission renewal is implemented.

See [adapter contract](./adapter-contract.json), [TRTT LOOP state machine](../architecture/execution-state-machine.json) and [Continuous Work Cycle](../../continuous-work-cycle/README.md).
