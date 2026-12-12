# DK-003 D1 Readiness Probe Blueprint

**Status:** Specification draft  
**Probe ID:** DK-003-D1  
**Owner authority:** Repository owner  
**Execution mode in this contribution:** Documentation and schema specification only

## 1. Purpose

The D1 Readiness Probe is a fail-closed gate that evaluates whether a requested module, repository task, or workflow is sufficiently identified, scoped, authorized, configured, secure, and evidenced to proceed to a separately authorized next stage.

A readiness decision is not an execution authorization. `READY` means only that the declared mandatory preconditions passed at the recorded time and scope.

## 2. Inputs

A probe request should contain:
- unique probe ID and timestamp;
- exact module identifier and task scope;
- repository identity, if repository work is in scope;
- declared dependencies;
- permission reference and expiry, if an operation requires authorization;
- evidence references and their evidence levels;
- declared runtime and enrollment state.

Secrets, credentials, personal data not needed for the decision, and raw private payloads must never be included.

## 3. Processing stages

1. **Normalize:** validate required fields and canonical identifiers.
2. **Resolve identity:** verify exact repository/module identity and visibility using an authorized source.
3. **Resolve scope:** compare requested work with the declared task scope.
4. **Check permission:** verify actor, action, resource, scope, expiry, and owner authority.
5. **Check configuration:** inspect required metadata without executing project code.
6. **Resolve dependencies:** verify mandatory dependencies and their evidence.
7. **Evaluate security:** apply fail-closed rules and data-classification limits.
8. **Validate evidence:** verify references, provenance, freshness, and evidence level.
9. **Evaluate governance/runtime:** confirm owner-review gates and explicit runtime/enrollment declarations.
10. **Emit result:** return a decision, per-check outcomes, blockers, timestamp, and evidence references.

## 4. Decision algorithm

- Any verified mandatory security failure or unknown identity: `BLOCKED`.
- Missing, expired, or insufficient permission: `HOLD`.
- Missing or stale mandatory evidence: `NOT_TESTED` or `HOLD`, depending on whether the evidence is absent or awaiting owner action.
- Scope mismatch or unresolved mandatory dependency: `HOLD`.
- `READY` only when every mandatory check is `PASS` and no blocker exists.
- Conflicting or malformed records: reject the request; do not infer a favorable result.

No weighted average may override a failed mandatory check.

## 5. Output

The result contains:
- probe and subject identifiers;
- decision and decision timestamp;
- policy version;
- per-check status and safe evidence reference;
- blockers and remediation hints;
- runtime and enrollment declarations;
- evaluator identity and audit correlation ID.

## 6. Non-goals

D1 does not merge PRs, delete branches, push to a default branch, deploy, execute arbitrary code, grant permissions, retrieve secrets, or convert a readiness result into blanket authorization.

## 7. Acceptance criteria

- Request and result schemas reject malformed required fields.
- Unknown identity cannot produce `READY`.
- Missing permission cannot produce `READY`.
- Security failure takes precedence over ordinary warnings.
- Missing evidence is never represented as PASS.
- Synthetic fixtures are visibly labelled synthetic.
- A result is reproducible from its policy version and evidence references.
