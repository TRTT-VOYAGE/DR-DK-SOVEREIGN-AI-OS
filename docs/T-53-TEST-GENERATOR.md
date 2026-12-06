# T-53 — Deterministic Test Generator

## Capability

T-53 adds a local CLI that generates Python `unittest` modules from a versioned JSON fixture contract. It supports bounded JSON Pointer assertions: `exists`, `equals`, `not_equals`, `includes`, and `type`.

## Contract

A specification contains `schema_version: 1`, a title, a JSON fixture, and 1–100 uniquely identified cases. Every case has a description, RFC 6901 path, operator and (where required) expected value.

## Security boundary

The specification is data only. It cannot provide imports, Python snippets, shell commands, executable expressions or test-runner commands. The generator emits fixed test templates and validated Python literals, performs no network or repository writes, rejects unsafe pointer segments and caps input at 128 KB / 32 pointer segments. Existing output files are never overwritten.

## Verification and limitations

Unit tests validate schema rejection, generated syntax, generated test execution, mismatch failure, unsafe paths, size limits and overwrite protection. Generated fixture tests are not proof of end-to-end application behavior; maintainers must connect them to real application code and runtime environments.
