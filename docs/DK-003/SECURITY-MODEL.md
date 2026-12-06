# D1 Security Model

## Principles
- Fail closed: uncertain identity, access, or security state never defaults to allow.
- Least privilege: evaluate only the minimum metadata required.
- Separation of duties: readiness evaluation cannot grant permission or approve its own changes.
- No secret handling: never collect or persist tokens, passwords, private keys, or recovery codes.
- Scope isolation: a probe cannot expand its own repository, module, or data scope.
- Auditability: record policy version, evaluator, timestamp, decision, and safe evidence references.

## Protected actions
Write, merge, delete, deploy, secret access, and private-resource access require separate authorization controls. A D1 READY result does not authorize any of these actions.

## Threat handling
- Spoofed repository or module identity: BLOCKED.
- Expired or mismatched permission: HOLD.
- Secret detected in an input or report: stop processing and redact/quarantine the record.
- Untrusted evidence: NOT_TESTED until provenance is verified.
- Conflicting policy versions: HOLD.
- Malformed input: reject without execution.

## Default posture
For this specification, runtime remains disabled and enrollment remains not enrolled. No code execution or deployment is part of this contribution.
