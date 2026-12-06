# D1 Status Model

## Probe decisions

| Decision | Meaning |
|---|---|
| READY | Every mandatory check is verified PASS; no blocker remains |
| HOLD | Work is paused for permission, owner decision, scope clarification, or dependency |
| BLOCKED | Identity/access/security violation prevents proceeding |
| NOT_TESTED | Evidence or inspection is insufficient to evaluate one or more mandatory checks |

## Per-check statuses

`PASS`, `FAIL`, `HOLD`, `BLOCKED`, and `NOT_TESTED`.

## Precedence

1. BLOCKED
2. HOLD
3. NOT_TESTED
4. READY

A FAIL on a mandatory security or identity check maps to BLOCKED. Other mandatory failures map to HOLD unless policy explicitly marks them as blocking.

## Truth rules

- A draft, plan, or synthetic fixture is not a verified test.
- A successful API response is not proof that downstream behavior works.
- A missing result is NOT_TESTED, not PASS.
- READY is scoped and time-bound; any material input change invalidates the prior decision.
- Never display SUCCESS for a probe. Use READY for the readiness decision and record execution/verification separately.
