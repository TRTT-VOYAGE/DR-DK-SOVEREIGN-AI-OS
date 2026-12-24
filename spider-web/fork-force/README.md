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
