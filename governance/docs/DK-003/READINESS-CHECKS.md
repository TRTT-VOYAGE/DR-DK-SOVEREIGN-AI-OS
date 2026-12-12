# D1 Readiness Checks

All checks are mandatory unless a future version explicitly defines a documented, owner-reviewed applicability rule. An inapplicable check must carry a reason; it must not silently disappear.

| Check | Name | PASS condition | Failure handling |
|---|---|---|---|
| D1-01 | Identity | Exact subject and repository identity verified | Unknown identity: BLOCKED |
| D1-02 | Scope | Requested action is within declared scope | Mismatch: HOLD |
| D1-03 | Permission | Actor/action/resource/scope/expiry authorization is valid | Missing or expired: HOLD |
| D1-04 | Access boundary | Access is limited to authorized resources and visibility | Unauthorized access: BLOCKED |
| D1-05 | Configuration | Required metadata is present and well-formed | Missing metadata: NOT_TESTED |
| D1-06 | Dependencies | Mandatory dependencies are identified and satisfied | Unresolved dependency: HOLD |
| D1-07 | Security | No mandatory security policy violation is detected | Verified violation: BLOCKED |
| D1-08 | Evidence | Required evidence is authentic, current, and traceable | Missing evidence: NOT_TESTED |
| D1-09 | Governance | Required owner review and decision gates are defined | Missing owner decision: HOLD |
| D1-10 | Runtime state | Runtime and enrollment are explicitly declared | Unknown state: NOT_TESTED |

## Evaluation order

Identity and access-boundary checks run before resource inspection. Permission is checked before any protected operation. Security blockers override readiness. Evidence is evaluated against the exact subject, scope, and policy version.

## Evidence fields

Each check result should include `check_id`, `status`, `reason_code`, and an optional non-sensitive `evidence_ref`. Do not copy secret-bearing evidence into the result.
