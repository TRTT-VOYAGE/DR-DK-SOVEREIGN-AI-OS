# T-37 — Code Provenance Tracker

## Purpose
Build a deterministic, read-only report from the OS-AI repository provenance registry and the T-32 fork parent/licence metadata map. Consolidate repository identity, fork/upstream evidence, GitHub licence metadata, conflicts and outstanding review work.

## Inputs
- `registry/repository-provenance.json`
- `inventory/t32-fork-parent-license-map-2026-12-05.json`

## Implementation
- `scripts/code_provenance_tracker.py` — standard-library-only report builder.
- `schemas/code-provenance-report.schema.json` — output contract.
- `tests/test_code_provenance_tracker.py` — unit and fail-closed regression tests.
- `.github/workflows/code-provenance-tracker.yml` — pull-request validation with read-only repository permission.

Run from the repository root:

    python scripts/code_provenance_tracker.py
    python -m unittest tests.test_code_provenance_tracker -v

Optional report file output is explicit:

    python scripts/code_provenance_tracker.py --output /tmp/code-provenance-report.json

Without `--output`, the report is written to stdout. Source files are never modified.

## Evidence semantics
- A GitHub SPDX value is metadata, not legal clearance.
- `NOASSERTION` and null are recorded as UNKNOWN, not as permission or proof of no licence.
- A fork flag or repository owner does not prove original authorship.
- A parent identity does not prove permission, commercial-use rights or clean provenance.
- Conflicting upstream or licence metadata is flagged for manual review; the tracker does not choose a winner.
- Every record remains `rights_decision=NOT_APPROVED` and `promotion_status=HOLD`.
- Authorship, commercial-use and security reviews remain `NOT_ASSESSED` until independent evidence is recorded.

## Security and runtime boundary
- No network calls, GitHub token, secret access, source checkout, source-code execution or automatic repository write.
- No package installation or third-party dependency.
- The same inputs produce the same report; no generated timestamp is included.
- CI uses `contents: read`; output is written only to the runner's temporary directory.
- Runtime remains disabled. This module is a local/CI metadata report builder, not an autonomous agent or legal compliance engine.

## Activation status
The tracker implementation can be tested in CI, but it does not enroll repositories, approve rights, or authorize code reuse. Promotion and any future integration require separate candidate-level review and explicit owner approval.
