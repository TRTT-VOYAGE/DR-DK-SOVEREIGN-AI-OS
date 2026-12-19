# TRTT LOOP — Structure Map

TRTT LOOP is the bounded execution subsystem controlled by LOOP BOSS. This folder defines its contracts, phases, lifecycle, policy gates, adapter boundaries, examples and offline tests. It is a documented reference structure, not an always-on runtime.

## Directory map

```text
loop-boss/loop/
├── README.md
├── contract.json
├── TRTT-LOOP-EXECUTION-CONTRACT.md
├── architecture/
│   ├── README.md
│   ├── lifecycle.md
│   └── state-machine.mmd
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
├── examples/
│   ├── task-envelope.example.json
│   └── completed-session.example.json
└── validation/
    └── validate_trtt_loop.py
```

Offline tests live in `loop-boss/tests/test_trtt_loop.py` and are included in the repository's existing unittest discovery.

## Responsibilities

- **LOOP BOSS Control Plane:** authorizes, routes, owns lifecycle state and decides STOP/HOLD.
- **TRTT LOOP:** executes the approved seven-phase sequence and returns evidence.
- **GUP:** supplies the bounded Child PR plan during PLAN.
- **Spider Web:** supplies approved repository identity/relationship evidence during CONNECT.
- **CHECKS / BUILD / EVIDENCE:** provide their own contracts; TRTT LOOP does not bypass them.

## Phase order

`CONNECT → PLAN → BUILD → CHECK → VERIFY → REPORT → REPEAT`

Every session has one task ID, one idempotency key and one authorized repository target. REPEAT may enqueue only a separately authorized bounded task; it is not an unbounded loop.

## Validation

```bash
python loop-boss/loop/validation/validate_trtt_loop.py
python -m unittest loop-boss/tests/test_trtt_loop.py -v
```

The validator is offline and checks contract consistency. Passing it does not prove GitHub access, cross-repository dispatch, an active worker, integration health or production readiness.

**LOOP BOSS CONTROLS. TRTT LOOP EXECUTES. ABU TAHER LEADS.**
