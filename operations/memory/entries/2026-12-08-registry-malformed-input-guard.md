# Registry validator malformed-input guard — 2026-12-08

## Finding
The engine registry validator dereferenced each repository record with `.get()` before checking that every array entry was an object. A malformed record such as `null` therefore raised an uncaught `AttributeError` instead of returning a controlled validation rejection.

## Change
- Reject non-object registry and engine-map inputs.
- Reject non-object entries in `repository_records` before reading fields.
- Add focused regression tests for each malformed-input boundary.

## Evidence
- Feature branch: `fix/registry-validator-malformed-records-20261208`
- Source change commit: `a23cfefa0dfae15c24613722dbe18eb3723e45cc`
- Test file commit: `3316c1d3e5d463fdb25a5bd71f666555b2ee9943`
- Tests: NOT TESTED locally in this connector-only session; GitHub Actions evidence will be recorded after PR checks complete.

## Scope and safety
Only the OS-AI repository validator, its focused tests, and this append-only memory entry are changed. No fork repositories, default branch, runtime settings, secrets, deployments, or publishing workflows are modified.
