# TRTT LOOP — Structure Map

TRTT LOOP is the bounded execution subsystem controlled by LOOP BOSS. DIAMOND KING ASSISTANT is the AI execution partner that submits the Owner's bounded task request to LOOP BOSS and receives the verified result back. This folder defines TRTT LOOP's contracts, phases, lifecycle, policy gates, adapter boundaries, examples and offline tests. It is a documented reference structure, not an always-on runtime.

## Directory map

```text
loop-boss/loop/
├── README.md
├── contract.json
├── TRTT-LOOP-EXECUTION-CONTRACT.md
├── architecture/
│   ├── README.md
│   ├── lifecycle.md
│   ├── state-machine.mmd
│   └── execution-state-machine.json
├── phases/
│   ├── README.md
│   ├── 01-connect.json
│   ├── 02-plan.json
│   ├── 03-build.json
│   ├── 04-check.json
│   ├── 05-verify.json
│   ├── 06-report.json
│   └── 07-repeat.json
├── schemas/
│   ├── task-envelope.schema.json
│   ├── phase-result.schema.json
│   └── execution-state.schema.json
├── policies/
│   ├── README.md
│   ├── stop-hold-policy.json
│   └── retry-policy.json
├── adapters/
│   ├── README.md
│   └── adapter-contract.json
├── continuity/
│   ├── README.md
│   └── adapter-contract.json
└── examples/
    ├── task-envelope.example.json
    └── completed-session.example.json
```

Offline tests live in `loop-boss/tests/test_trtt_loop.py` and are included in the repository's existing unittest discovery.

## Responsibilities and hand-off

- **DIAMOND KING ASSISTANT:** receives the Owner's request, prepares the bounded task envelope, uses only approved tools and reports verified outcomes.
- **LOOP BOSS Control Plane:** validates authority and scope, routes the task, owns lifecycle state and decides STOP/HOLD.
- **TRTT LOOP:** executes the accepted seven-phase sequence and returns evidence.
- **GUP:** supplies the bounded Child PR plan during PLAN.
- **Spider Web:** supplies approved repository identity/relationship evidence during CONNECT.
- **CHECKS / BUILD / EVIDENCE:** provide their own contracts; TRTT LOOP does not bypass them.

The formal logical bridge is [DIAMOND KING ASSISTANT ↔ LOOP BOSS ↔ TRTT LOOP](../integrations/diamond-king-assistant-bridge.json).

## Spider Web Loop ↔ GUP Loop\n\nThe [Spider Web Loop](./spider-loop/README.md) selects one evidence-backed candidate, passes it through LOOP BOSS authorization, GUP preflight and the TRTT LOOP phases, then returns to Spider Web only after Owner-reviewed merge is independently verified. One Child PR per task; no automatic merge or permission renewal. This is a documented interface, not a live dispatcher.\n\n## Continuous Work Cycle connection

The [TRTT LOOP continuity adapter](./continuity/README.md) maps each phase result into a checkpoint request for the [ONE CONTINUOUS WORK CYCLE](../continuous-work-cycle/README.md). Only a VERIFY-confirmed checkpoint with matching task identity and exact head SHA can be resumed. The adapter is a documented interface, not a live persistence or dispatch service. A new task requires fresh LOOP BOSS acceptance.

Machine-readable transitions: [execution-state-machine.json](./architecture/execution-state-machine.json).

## Phase order

`CONNECT → PLAN → BUILD → CHECK → VERIFY → REPORT → REPEAT`

Every session has one task ID, one idempotency key and one authorized repository target. REPEAT may enqueue only a separately authorized bounded task; it is not an unbounded loop. The `♾️` symbol starts one bounded user-invoked session, not a background process.

## Validation

```bash
python loop-boss/loop/validation/validate_trtt_loop.py
python -m unittest loop-boss/tests/test_trtt_loop.py -v
```

The validator is offline and checks contract consistency. Passing it does not prove GitHub access, cross-repository dispatch, an active worker, integration health or production readiness.

**DIAMOND KING ASSISTANT HANDS OFF. LOOP BOSS CONTROLS. TRTT LOOP EXECUTES. ABU TAHER LEADS.**
