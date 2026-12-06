# Evidence and change records

## Status vocabulary

| Status | Meaning |
|---|---|
| PASS | The named check ran and succeeded on the stated commit. |
| FAIL | The named check ran and failed; include the observed failure. |
| NOT TESTED | No relevant test or live run was executed. |
| NOT VERIFIED | Evidence is insufficient to confirm the claim. |
| BLOCKED | A specific permission, owner action, credential or dependency prevents progress. |

## Minimum change record

For each meaningful change, record:

- Repository full name and immutable ID.
- Date, feature branch, base SHA and resulting commit SHA.
- Files changed and purpose.
- Pull request URL and current state.
- Exact test commands and results.
- GitHub read-back evidence.
- External integrations that were tested, or explicitly marked NOT TESTED.
- Remaining blockers and required owner action.

## Truth rule

Do not count plans, documentation or placeholder interfaces as completed product capability. Do not claim a live integration without a successful test against the real service. Preserve append-only audit history; add dated corrections rather than rewriting earlier evidence.
