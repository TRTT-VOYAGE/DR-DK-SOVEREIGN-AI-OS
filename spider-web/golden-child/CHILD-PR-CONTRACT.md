# Golden Child PR Contract

## 1. Identity and ownership

Every Child PR must identify exactly one target repository by canonical `owner/name`, stable repository ID when available, default branch, PR URL, branch and exact head SHA.

- Human Owner: ABU TAHER.
- AI engineering partner: DIAMOND KING ASSISTANT.
- Mother control hub: TRTT-LOOP-BOSS-CORE PR #616.
- A Child PR is not a second Mother PR.

## 2. Scope discipline

- One repository-specific Child PR per target repository.
- Keep implementation, docs, tests and evidence for that target inside its Child PR.
- Do not silently widen scope to neighboring repositories.
- Do not copy private source, private identifiers, credentials, personal records or secrets into public repositories.
- README links, common ownership and portfolio membership are not technical dependency evidence.
- No default-branch direct writes, force-push, branch deletion, repository deletion, settings/ruleset changes or secret operations.

## 3. Required PR contents

Each Child PR must contain:
1. A clear purpose and target-repository identity.
2. Bounded changed-path list and implementation summary.
3. Dependency classification with evidence, or explicit NOT VERIFIED.
4. Security/privacy boundary and rollback notes for meaningful code changes.
5. Exact-head validation record.
6. Evidence index update reference for the Mother PR.

## 4. Evidence labels

Use only these labels:

- **PASS** — the exact required check ran against the stated commit and succeeded.
- **FAIL** — an executed check failed; include its run and failing step.
- **NOT TESTED** — no execution evidence exists.
- **NOT VERIFIED** — available evidence is indirect or insufficient.
- **BLOCKED** — a required permission, review, dependency or prerequisite is unavailable.
- **TODO** — work is explicitly not yet attempted.

Never translate a queued or in-progress workflow into PASS. Never treat static read-back as a test result.

## 5. Exact-head rule

Evidence must match the current PR head SHA. If the branch changes, previous exact-head check results do not prove the new head. Record each new head and its corresponding checks. A skipped workflow is NOT TESTED.

## 6. Workflow and runtime boundary

- No manual workflow dispatch unless the Owner explicitly authorizes that specific dispatch.
- No privileged auto-merge controller dispatch as an incidental side effect.
- No production deployment, live crawler, production activation or cross-repository write unless separately authorized and technically gated.
- Automatic PR checks may run only where active Owner/governance authorization permits them.
- No Child PR may merge merely because it exists or because a workflow is green. Apply the current governance delegation and required reviews.

## 7. Relationship graph

Every edge must be classified:

| Edge type | Minimum proof |
|---|---|
| `scope_member` | Owner-approved inventory entry plus repository identity |
| `portfolio_listing` | Exact public README or documentation link |
| `technical_dependency` | Source/configuration evidence identifying dependency and direction |
| `api_integration` | Caller, endpoint and contract/configuration evidence |
| `runtime_integration` | Authorized runtime evidence with reproducible result |

Never infer a stronger edge from a weaker one.

## 8. Mother PR evidence update

The Mother PR #616 remains OPEN and UNMERGED. Its evidence index records each Child PR URL, target repository, head SHA, changed paths, check state and unresolved blockers. Do not close or merge the Mother PR.

## 9. Completion definition

A Child PR is implementation-complete only when:
- required files are present;
- exact-head checks have final results;
- failures are resolved or explicitly accepted by the Owner;
- security and privacy boundaries are preserved;
- the Mother Evidence Index points to the exact PR and commit.

A PR being opened is not completion. A passing CI run is not proof of production readiness.
