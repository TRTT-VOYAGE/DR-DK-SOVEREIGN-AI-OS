# DIAMOND KING ENGINE — Portfolio Mother PR Operating Contract

**Document ID:** `DKE-PORTFOLIO-MOTHER-PR-001`  
**Owner:** ABU TAHER — TRTT-VOYAGE  
**AI engineering worker:** DIAMOND KING (ChatGPT)  
**Canonical control-plane repository:** `TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE`  
**Status:** OPERATING CONTRACT PROPOSAL — registry-backed execution is not yet automated

> **BISMILLAH FIRST. TRUTH ALWAYS. HUMAN LEADS. AI ASSISTS. GITHUB PROVES.**

## 1. Owner directive translated into a repository model

The Owner's requested target is one canonical **Mother PR per eligible repository**:

- One repository maps to one canonical Mother PR record.
- The planning target is 104 public repositories and 104 corresponding Mother PR records.
- The number 104 is a target, not a verified live inventory or completion claim.
- Reconcile actual repository identity, visibility, archive state, access, existing PRs and existing onboarding work before assigning a Mother PR.
- If an existing PR already fulfills the Mother PR acceptance criteria, adopt and reference it; do not create a duplicate.
- If a repository is inaccessible, private, archived, third-party, or otherwise ineligible, record the reason and do not manufacture a public Mother PR.

The Mother PR is the repository's integration/onboarding contract. It does not mean every source file should be copied into this control-plane repository.

## 2. What “everything connected to the Engine” means

DIAMOND KING ENGINE is the **coordination and evidence layer**, not a giant source-code dumping ground.

Connect repository work through stable, inspectable references:

1. Canonical repository URL and repository identity.
2. Mother PR URL, base/head refs and exact head SHA.
3. Existing relevant PRs, issues, releases and source documents.
4. Product/module ownership and source-of-truth boundary.
5. Dependency and interface edges between repositories.
6. CI/test evidence, changed paths, licence/provenance findings and security status.
7. Verified merge commit and post-merge read-back, when applicable.

Keep each product's source code, tests, release workflow and runtime in its own repository. The Engine stores only approved shared runtime components, contracts, adapters, metadata and references. Do not copy entire repositories, private source, customer records, credentials, or third-party code into the Engine.

## 3. Mother PR lifecycle

`DISCOVER → IDENTIFY → AUDIT → DEDUPLICATE → PLAN → FEATURE BRANCH → IMPLEMENT → TEST → READ BACK → MOTHER PR → REVIEW / REQUIRED CHECKS → ELIGIBLE MERGE → POST-MERGE VERIFY → REGISTER`

### Gate A — Repository identity and eligibility

- Confirm canonical owner/name, stable repository ID, visibility, default branch and archive status from GitHub.
- Confirm the repository is in the approved Owner portfolio.
- Classify first-party, fork, upstream/third-party and private repositories separately.
- Never assume public visibility grants a licence or derivative-work permission.
- Keep private repositories in a separate private-safe lane; never expose private identities or metadata in public registries without explicit authorization.

### Gate B — Existing-work deduplication

- Search open, closed and merged PRs plus relevant issues and branches.
- Identify any existing onboarding, integration, governance or Mother PR candidate.
- Reuse the canonical existing PR if it already satisfies the acceptance criteria.
- Do not create a second Mother PR for the same repository merely to satisfy a count.
- Record superseded, blocked, stale and duplicate candidates with evidence; preserve their history.

### Gate C — Mother PR minimum acceptance

A repository's Mother PR should establish, where appropriate:

- Repository purpose, ownership and source-of-truth boundary.
- Repository-specific `AGENTS.md`, `TheRules`, contribution, licence and security requirements.
- Relevant code/docs entry points and current capability status.
- A dependency/interface map to the Engine and related products.
- Safe integration mode and allowed operations.
- Tests/checks and exact evidence available.
- Known blockers, untested behavior and follow-up child work.

The scope is tailored to the repository. Do not add generic placeholder files just to make every Mother PR look identical.

### Gate D — Review, merge and proof

- A PR is not merged because it is open, approved, or marked mergeable.
- Verify the exact head SHA, required checks, review state, conflicts and repository-specific policy before merging.
- Never self-approve or bypass GitHub-enforced reviews, branch protections, rulesets or required checks.
- Merge only when the active portfolio delegation and repository rules permit it.
- After merge, re-fetch the PR state and merge SHA, then read back the changed files from the default branch.
- Record runtime, deployment and production behavior as NOT TESTED unless separately exercised with evidence.

## 4. Parent → Child → Grandchild relationship

- **Mother PR:** establishes a repository's baseline integration contract.
- **Child PRs:** implement distinct, useful work within that repository or a dependent repository. Each child has its own acceptance criteria and evidence.
- **Grandchild PRs:** extend merged child work only when a real dependency or product improvement justifies them.
- Stack a child on a Mother PR branch only when the dependency is real and explicitly recorded. Otherwise target the default branch after the Mother PR merges.
- Do not generate two child PRs as a quota. Create separate children only for independent, reviewable tasks.
- Never claim the next generation is ready until its parent dependency and tests are verified.

## 5. Engine integration boundaries

| Layer | Responsibility | Required evidence |
|---|---|---|
| Portfolio registry | One canonical repository record and Mother PR pointer per eligible repo | Live GitHub metadata and deduplication result |
| Governance | Rules, ownership, licence, privacy, permissions and risk classification | Current policy files and audit timestamp |
| Product/source repositories | Own their code, docs, tests, runtime and releases | Repository-local PRs and checks |
| Shared Engine | Approved reusable modules, contracts and adapters | Versioned interfaces, tests and provenance |
| Dependency graph | Explicit parent/child and interface relationships | Source-backed edges; no inferred runtime links |
| Evidence index | PRs, SHAs, checks, reviews, merges and limitations | Exact GitHub references and timestamps |
| Release layer | Separately authorized deployment/publication | Deployment identifier and live smoke/read-back proof |

## 6. Status vocabulary

Use only evidence-backed states:

- `DISCOVERED` — repository candidate found; audit incomplete.
- `AUDITED` — identity, policies, licence, overlap and scope inspected.
- `MOTHER_PR_OPEN` — canonical Mother PR exists and is open.
- `BLOCKED` — a named policy, licence, permission or dependency prevents progress.
- `STALE` — evidence must be refreshed before action.
- `MERGE_ELIGIBLE` — exact-head checks and all required platform/repository gates are satisfied.
- `MERGED` — GitHub confirms merged state and merge SHA.
- `POST_MERGE_VERIFIED` — default-branch read-back and required post-merge checks are complete.
- `NOT_TESTED` / `NOT_VERIFIED` — evidence is absent or insufficient.

Do not use a single green status to conceal failed, blocked or untested dimensions.

## 7. Public-fleet target and reconciliation

The 104-public-repository target must be reconciled against live GitHub inventory. A valid completion report needs:

- A dated repository inventory with stable IDs and visibility.
- A per-repository eligibility decision.
- Exactly one canonical Mother PR reference for every eligible public repository.
- Explicit exclusions with reasons; no silent dropping.
- A per-Mother-PR exact-head, review, checks, merge and post-merge status.
- A duplicate scan proving that multiple PRs have not been counted as separate Mother PRs for one repository.

Until that reconciliation exists, report `TARGET: 104` and `LIVE COMPLETION: NOT VERIFIED`. Do not claim 104/104.

## 8. Security, privacy and provenance

- No credentials, tokens, private personal data, customer data or unredacted private records in public PRs or registries.
- No private repository source or metadata exported into this public control plane.
- Preserve upstream copyright, licences and attribution. Missing/unclear licence means BLOCKED for derivative source reuse.
- Use least privilege, feature branches, PR-only cross-repository writes and idempotent task identities.
- No bulk issue creation, mass PR submission, branch deletion, force push, direct default-branch writes or bypass of platform controls.
- Live publishing, production deployment, billing, DNS, permissions and destructive/security-sensitive operations remain separate authorization gates.

## 9. Current implementation boundary

This document defines the operating contract only. It does not itself:

- Discover and reconcile all 104 repositories automatically.
- Create or merge 104 Mother PRs.
- Import or synchronize all repository code/docs.
- Execute cross-repository writes or run a background worker.
- Prove that Engine adapters, product integrations or deployments are live.

Those capabilities require separately implemented modules, repository-specific PRs, tests, permissions, workflow evidence and post-merge verification.

**Acceptance principle:** ONE REPOSITORY → ONE CANONICAL MOTHER PR → MANY EVIDENCE-BACKED, DISTINCT CHILD TASKS → ENGINE INTEGRATION BY CONTRACT AND REFERENCE, NOT SOURCE-CODE DUMPING.
