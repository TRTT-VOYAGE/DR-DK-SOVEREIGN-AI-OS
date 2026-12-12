# DR-DK Bug Repro Lab

A deterministic, offline-only fixture checker for turning a reported bug symptom into a repeatable reproduction case.

## Run

```bash
node --test tests/test_bug_reproduction.mjs
```

Import `reproduce` from `products/bug-repro-lab/bug-repro.mjs` and pass a JSON specification.

## Specification

```json
{
  "schema_version": 1,
  "title": "Checkout loses selected currency",
  "fixture": { "checkout": { "currency": "USD", "ready": true } },
  "checks": [
    {
      "id": "currency",
      "description": "Currency remains USD",
      "path": "/checkout/currency",
      "operator": "equals",
      "value": "USD"
    }
  ]
}
```

Supported operators: `exists`, `equals`, `not_equals`, `includes`, `truthy`, `falsy`, and `type`. Paths use RFC 6901 JSON Pointer. A case is `REPRODUCED` when every declared symptom check matches the supplied fixture; otherwise it is `NOT_REPRODUCED`.

## Safety and limits

- Processes supplied JSON fixtures only; it does not execute application code, shell commands, scripts, or expressions.
- No network, GitHub API, repository checkout, tokens, credentials, or external services.
- Rejects prototype-related path segments and malformed JSON Pointer escapes.
- Maximum 256 KB serialized specification, 100 checks, and 32 pointer segments.
- A reproduced fixture is evidence that the declared symptom matches the fixture, not proof that the underlying application defect exists. Real application reproduction still requires an isolated runtime and maintainer verification.
