# Persistent Evidence Ledger & Recovery Contract

**Status:** OFFLINE APPEND/VALIDATION/RECOVERY IMPLEMENTATION — no hosted service or background worker.

## Record model

The ledger is newline-delimited JSON (JSONL). Each event carries a task/chain identity, idempotency key, unique operation key, repository, branch, exact head SHA, stage, status, evidence references, UTC timestamp, sequence, predecessor hash and its own SHA-256 hash.

- Append only: existing records are never rewritten by the API.
- Integrity: each event hashes its canonical content and points to the prior event hash.
- Replay prevention: an operation key may appear only once.
- Identity continuity: chain, task, idempotency key, repository and branch remain fixed within one ledger.
- Supersession: corrections are new SUPERSEDE events referencing an earlier event; historical rows remain intact.
- PASS requires at least one evidence reference.
- A changed head SHA invalidates the previous checkpoint for resume.

## Recovery decisions

| Decision | Condition |
|---|---|
| NO_CHECKPOINT | No events exist. |
| BLOCKED | Task identity mismatch or latest state is FAIL/BLOCKED/HOLD/waiting. |
| RESTART_REQUIRED | Exact head SHA changed. |
| REVALIDATE | Latest status is NOT VERIFIED, NOT TESTED or TODO. |
| RESUME_FROM_NEXT_STAGE | Latest event is valid for exact chain/task/idempotency/repository/branch/head and is not blocked. |

The caller must supply the expected identity. Recovery is deterministic and offline; it does not fetch or verify GitHub evidence URLs. Evidence references are pointers, not independent proof.

## Use

`append_event(path, payload)` validates the existing ledger and appends one event with flush + fsync. `read_ledger(path)` validates the complete JSONL file and hash chain. `recover(path, ...)` returns a fail-closed decision. The CLI validates an existing ledger file.

## Boundaries

No GitHub polling, automatic PR creation, scheduling, daemon, cloud persistence, cross-repository sync, automatic merge, deployment or always-on execution is implemented. A caller must store and supply the ledger file. Filesystem-level multi-writer locking is not provided; serialize writers externally.
