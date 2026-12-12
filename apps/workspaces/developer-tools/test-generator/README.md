# DR-DK Test Generator

Generate deterministic Python `unittest` modules from bounded JSON contract fixtures.

## Usage

```bash
python scripts/test_generator.py --spec examples/test-generator.account.json --output tests/generated/test_account_contract.py
python -m unittest tests.generated.test_account_contract -v
```

The generator emits assertions for JSON Pointer paths using `exists`, `equals`, `not_equals`, `includes`, and `type`. Generated source contains only validated JSON literals and fixed assertion templates. Review generated tests before running them.

## Safety

- Offline only; no network, GitHub API, shell commands from the specification, credentials, or external services.
- The specification cannot provide Python code, imports, test commands, or arbitrary expressions.
- RFC 6901 pointers are bounded to 32 segments and reject prototype-related path names.
- Input is limited to 128 KB and 100 cases.
- Existing output files are never overwritten.
- Generated tests validate the supplied fixture contract. They do not prove application behavior unless a maintainer connects the assertions to a real application boundary.
