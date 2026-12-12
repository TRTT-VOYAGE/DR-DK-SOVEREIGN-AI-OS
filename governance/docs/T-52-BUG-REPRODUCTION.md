# T-52 — Bug Reproduction

## Capability

DR-DK Bug Repro Lab converts a structured JSON fixture and a bounded set of observable checks into a deterministic reproduction result. It is intentionally an offline fixture verifier, not an arbitrary-code runner.

## Result semantics

- `REPRODUCED`: every declared symptom check matched the supplied fixture.
- `NOT_REPRODUCED`: one or more declared checks did not match.
- Each result includes check-level pass/fail, JSON Pointer, operator and actual value/type where available.

A fixture result does not prove that the original application defect exists. A maintainer must connect the fixture to a real isolated application test before claiming end-to-end reproduction.

## Security boundaries

No dynamic evaluation, shell execution, network access, GitHub API calls, tokens, repository mutation or production runtime access. JSON Pointer traversal is bounded and blocks prototype-related keys. Input is capped at 256 KB, 100 checks and 32 pointer segments.

## Verification

The Product Factory CI runs `node --test tests/test_bug_reproduction.mjs` for this product and its test file. CI uses local synthetic fixtures only. Live application reproduction and production verification remain NOT TESTED.
