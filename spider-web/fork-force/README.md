# FORK_FORCE — Spider Web / LOOP inventory

This registry is a discovery-only lane for public repositories owned by TRTT-VOYAGE that GitHub owner-scoped search identifies as forks. It is intentionally separate from the 104 public target-repository portfolio and the private repository lane.

## Current snapshot

- Inclusive owner-scoped search: 438 repositories.
- Non-fork owner-scoped search: 106 repositories.
- Set difference: 332 public fork candidates.
- Manifest: `fork-inventory-2026-12-24.json`.

Each candidate is a `FORK_FORCE` scope member only. A row is not a technical dependency, API connection, source-code approval, or runtime integration.

## Fail-closed boundaries

- Parent/source identity and licence/provenance review remain pending until checked per repository.
- Runtime and production activation remain disabled.
- Default-branch writes are prohibited by this inventory contract.
- Permitted operations are limited to `inspect` and `dry_run`.
- Do not copy upstream source or change a fork as part of inventory intake.
- A GitHub licence field is metadata, not a legal determination or proof of commercial-use rights.

## Deterministic validation

Run from the repository root:

```bash
python operations/scripts/validate_fork_force_inventory.py
python -m unittest discover -s operations/tests -p "test_fork_force_inventory.py" -v
```

The validator is offline and read-only. The pull-request workflow repeats the validation and unit tests with read-only Actions permissions. It does not call GitHub APIs or write to any repository.
# FORK_FORCE — Discovery Inventory

`FORK_FORCE` is the separate discovery lane for public repositories that are GitHub forks owned by `TRTT-VOYAGE`. It is not part of the 104 public target-repository count and does not imply code adoption, technical integration, or production readiness.

## Current snapshot

- Manifest: [`fork-inventory-2026-12-24.json`](./fork-inventory-2026-12-24.json)
- Search snapshot: `user:TRTT-VOYAGE fork:true` returned 438; `user:TRTT-VOYAGE fork:false` returned 106; the difference is 332 candidate repositories.
- Recorded inventory: 332 public fork rows with unique repository names and GitHub repository IDs.
- Parent/source identity and licence metadata are still pending for every row in this snapshot.
- Repository code inspection and provenance review have not been completed.

The counts are a dated search snapshot, not a live synchronization guarantee. Re-run discovery and reconcile additions/removals before treating the inventory as current.

## Safety boundary

Every row is discovery-only:

- `fork` must remain `true`; visibility is `public`.
- `parent_identity_status` and `license_status` remain `PENDING`.
- `provenance_status` remains `NOT_ASSESSED`.
- `integration_status` remains `DISCOVERY_ONLY`.
- `runtime_enabled` is `false`.
- Permitted operations are exactly `inspect` and `dry_run`.
- Production activation and default-branch writes are prohibited.
- The FORK_FORCE lane remains separate from the 104 public target repositories.

A GitHub fork relationship or licence metadata is not proof of authorship, permission, provenance, or commercial-use rights. Do not copy, merge, deploy, or reuse forked code until repository-specific provenance, licence, security, and owner-authorization gates are completed.

## Offline validation

The validator uses only the Python standard library and performs no network calls or writes:

```bash
python spider-web/fork-force/validation/validate_fork_inventory.py
python -m unittest discover -s spider-web/fork-force/tests -v
```

The JSON Schema is at [`schemas/fork-inventory.schema.json`](./schemas/fork-inventory.schema.json). Pull requests changing this lane run the read-only workflow [`FORK_FORCE Inventory Validation`](../../.github/workflows/fork-force-inventory-validation.yml).

Passing validation proves internal consistency of this snapshot and its safety flags only. It does not prove that the repositories remain forks, that parent/licence metadata is current, or that any technical/runtime integration exists.
