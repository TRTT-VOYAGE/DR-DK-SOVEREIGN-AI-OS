# DK-008 — Callback Integrity Audit

**Trigger:** 008 | **Status:** merged audit code; fixture repair in follow-up PR; not production verification  
**Scope:** Worker terminal callback and private-runtime asynchronous executor callback contracts.

## Audit coverage
- Authentication: missing, wrong-scheme, wrong-value and invalid configured secrets fail closed.
- Identity binding: event route, stored task ID and exact attempt number are checked.
- Lifecycle safety: stale/superseded attempts cannot close; duplicate same-outcome terminal callbacks are idempotently acknowledged; conflicting terminal outcomes are rejected.
- Payload safety: strict field sets, safe result codes and malformed JSON are rejected.
- Handoff: private runtime authenticates executor callbacks and forwards the terminal identity to ingress.

## Verification boundary
The audit suite uses in-process handlers and isolated in-memory fixtures. It does not contact deployed Cloudflare Workers, production D1, real secrets, a live executor, GitHub App APIs or a public callback endpoint. No production callback security claim is made.

## Acceptance
- Dedicated DK-008 tests run in Governance Contract Validation and pass on the follow-up head.
- The first post-merge run exposed missing D1-binding and callback-secret fixture setup (10/14 tests failed); follow-up repair supplies isolated stubs/secrets without contacting production.
- Existing Worker/private-runtime/Agent Bridge suites remain in the same CI gate.
- Changed files are read back from the feature branch; CI evidence and append-only memory are recorded.
- Trigger remains planned until all acceptance evidence is green and owner reviews/merges the PR.
