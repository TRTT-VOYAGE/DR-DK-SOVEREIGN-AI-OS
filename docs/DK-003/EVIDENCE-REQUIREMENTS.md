# D1 Evidence Requirements

## Evidence levels

| Level | Meaning | Can prove live readiness? |
|---|---|---|
| E0 | No evidence | No |
| E1 | Synthetic fixture or illustrative example | No |
| E2 | Documentary source or configuration snapshot | Only the specific documented fact |
| E3 | Independently verified live evidence | Yes, within its scope and freshness |

## Required metadata
- Evidence reference and source.
- Subject/module/repository identity.
- Scope covered.
- Capture timestamp and freshness policy.
- Evidence level and verifier.
- Policy version.
- Integrity reference where available.

## Rules
- Never promote E1 or E2 to E3 by wording alone.
- Never reuse evidence from another trigger or unrelated repository.
- Evidence must support the exact check it is attached to.
- Missing, inaccessible, stale, or contradictory evidence is NOT_TESTED or HOLD.
- Do not store credentials or private payloads in the evidence ledger.

## This contribution
The included JSON example is E1 synthetic data. No live D1 probe was executed by this documentation change.
