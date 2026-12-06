# T-40 — Capability Evidence Ledger

## Purpose

Create one deterministic, read-only inventory of capability declarations already present in the OS-AI engine map, Godown resource registry and trigger registry. Preserve the difference between a declared capability, an implemented CI contract and an independently verified live capability.

## Inputs

- `registry/engine-map.json`
- `registry/godown-resource-capabilities.json`
- `config/dk-100-trigger-registry.json`

## Implementation

- `scripts/capability_evidence_ledger.py` — standard-library-only ledger builder and fail-closed validator.
- `schemas/capability-evidence-ledger.schema.json` — machine-readable output contract.
- `tests/test_capability_evidence_ledger.py` — unit and policy-boundary tests.
- `.github/workflows/capability-evidence-ledger.yml` — read-only PR validation.

Run from the repository root:

```sh
python -m py_compile scripts/capability_evidence_ledger.py
python -m unittest tests.test_capability_evidence_ledger -v
python scripts/capability_evidence_ledger.py
python scripts/capability_evidence_ledger.py --output /tmp/capability-evidence-ledger.json
```

## Evidence semantics

- A registry row is a declaration and a traceable source reference, not independent proof that a capability works.
- A README, architecture diagram, workflow file, trigger selection or routing result is not proof of live execution.
- A passing CI contract proves only the tested contract in that CI environment; it does not prove a deployed service, production credentials, model inference, cross-repository operation or end-user outcome.
- Trigger status `implemented` is preserved as a registry value; this ledger does not independently re-test the trigger or upgrade its evidence status.
- Godown resources remain governed by their source `HOLD`, rights and planning-only fields. Registration grants no permission.
- All ledger records retain `evidence_status=NOT_INDEPENDENTLY_VERIFIED` and `execution_allowed=false`.
- The ledger reports the declared runtime flag without treating it as proof of availability. Its own runtime remains disabled.

## Security and runtime boundary

- No network calls, tokens, secrets, repository writes, source checkout or third-party source execution.
- No rights, authorship, security, commercial-use or promotion approval is inferred.
- The report is deterministic for unchanged input files and writes to stdout unless an explicit output path is supplied.
- GitHub Actions uses `contents: read`; generated output stays in the runner temporary directory.

## Activation status

T-40 provides a traceable capability evidence inventory, not an integration enabler. Any capability promotion requires separate source review, evidence, tests and the applicable Owner approval. Runtime activation is outside this trigger.
