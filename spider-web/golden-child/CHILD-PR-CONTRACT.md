# Golden Child PR Contract

## 1. Identity and ownership

Every Child PR must identify exactly one target repository by canonical `owner/name`, stable repository ID when available, default branch, PR URL, branch and exact head SHA.

- Human Owner: ABU TAHER.
- AI engineering partner: DIAMOND KING ASSISTANT.
- Historical Parent / Mother control hub: TRTT-LOOP-BOSS-CORE PR #616 ([merged](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/616)).
- The existing merged control-hub baseline is reused; do not create a replacement Mother PR.
- New repository work proceeds as one bounded Child PR per coherent task and target repository.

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
6. A repository-local lineage/evidence record reference identifying its verified parent, if any.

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

## 8. Parent and Child lineage evidence

The historical control-hub Parent PR #616 is **MERGED** (merge commit `16d86684df614561a9341bacc7970ca166dafbde`). The Golden Child baseline PR #622 is also **MERGED** (merge commit `a4fddf98e1b73f4d6a770177ecb2a58d2ab8b4c8`; exact head `109f0cc6701c669f18ee505fec4116791b623667`).

- Do not create a replacement Mother PR when the merged control-hub baseline already exists.
- Maintain current lineage and evidence in this repository's `evidence-record.md` and manifest; a merged PR is immutable and is not an editable evidence index.
- Each new Child PR must identify the most relevant verified merged parent and record its own exact head, changed paths, checks, review state and merge outcome.
- If the parent is not merged or its impact is unclear, stop and mark the dependent Child task BLOCKED / NOT VERIFIED.

## 9. Completion definition

A Child PR is implementation-complete only when:
- required files are present;
- exact-head checks have final results, or their NOT TESTED state is explicit;
- failures are resolved or explicitly accepted by the Owner;
- security and privacy boundaries are preserved;
- the repository-local lineage/evidence record points to the exact PR and commit.

A PR being opened is not completion. A passing CI run is not proof of production readiness.
