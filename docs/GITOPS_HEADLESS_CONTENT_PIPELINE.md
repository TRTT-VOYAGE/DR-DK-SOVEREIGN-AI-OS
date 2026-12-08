# Governed GitOps and Headless Content Pipeline

**System:** DR-DK SOVEREIGN AI OS 👑💎  
**Status:** Architecture specification; live end-to-end integration NOT TESTED.

## 1. Design

GitHub is the source of truth for code, workflow definitions, review history, releases, and evidence. The OS-AI control plane routes requests to repository-scoped workers. A workflow may prepare code or content automatically, but merge, production deployment, external publishing, destructive actions, and secret changes remain human-approved.

## 2. GitOps change lifecycle

```text
Owner request / approved trigger
          |
          v
Identity + permission + scope check
          |
          v
Repository registry and policy routing
          |
          v
Read-only repository inspection
          |
          v
Scoped feature branch + proposed changes
          |
          v
Tests / lint / build / security / link checks
          |
          v
Evidence report + pull request
          |
          v
Human review and explicit merge
          |
          v
Post-merge verification
          |
          v
Optional deployment gate -> smoke test -> release record
```

Required controls:

- Resolve repository identity from the live registry; never infer owner/name.
- Respect repository-specific pause and authorization boundaries.
- Least-privilege workflow permissions; pin third-party Actions to reviewed immutable references.
- Use concurrency groups and idempotency keys to prevent duplicate work.
- Do not use secrets in command output, URLs, generated artifacts, or PR text.
- Do not bypass branch protection or approval requirements.
- Failed checks stop promotion and produce a factual failure report.
- Keep an append-only evidence record with request, repo, branch, commit, PR, workflow run, reviewer/approval, merge SHA, deployment, and verification state.

## 3. Headless content pipeline

```text
Content source / editorial brief
          |
          v
Ingest + provenance + rights check
          |
          v
Normalize metadata + canonical URL + media references
          |
          v
Draft generation (no public side effects)
          |
          v
Editorial / factual / link / SEO / accessibility QA
          |
          v
Preview artifact + evidence report
          |
          v
Human approval
          |
          v
Publisher adapter (only approved target)
          |
          v
Publish confirmation + canonical URL verification
          |
          v
Append-only content release record
```

Content states: `INGESTED`, `DRAFT`, `QA_FAILED`, `READY_FOR_REVIEW`, `APPROVED`, `PUBLISHED`, `PUBLISH_FAILED`, `VERIFIED`.

A generated draft is not a published article. A publisher API response is not proof that the public URL renders. Verify the canonical URL after publishing. Respect copyright, attribution, affiliate disclosure, editorial standards, and platform terms.

## 4. Repository registry contract

Each record should include:

- Immutable GitHub repository ID and canonical full name.
- Default branch and observed head SHA.
- Visibility, archived flag, owner permission, fork flag, parent/upstream.
- License identifier and provenance confidence.
- Repository class, product role, pause/authorization status.
- README path, SVG usage state, Pages/app URL and publication adapter.
- CI workflow paths, test/build commands, latest run evidence.
- Link audit timestamp and categorized results.
- Last successful PR, merge SHA, deployment and smoke-test evidence.

The registry must distinguish missing data from false values. Never infer “not a fork” when fork metadata was unavailable.

## 5. Workflow components

- **Intake:** validates request, identity, authorization and scope.
- **Router:** maps task type to repository class and allowed worker.
- **Inspector:** reads metadata, code, branches, PRs, Actions and tests.
- **Builder:** edits only an authorized feature branch.
- **QA:** executes deterministic checks and records output.
- **PR publisher:** opens a reviewable PR with evidence.
- **Approval gate:** waits for owner/reviewer action.
- **Promoter:** merges/deploys/publishes only after explicit approval and policy checks.
- **Verifier:** reads back commit and checks live destination.
- **Memory writer:** appends facts; never rewrites historical evidence.

## 6. CRM / EOM / SSA integration readiness

CRM, EOM, and SSA are future product workstreams, not assumed live integrations. Each needs its own product repository, data model, access policy, API contract, tests, deployment and privacy/security review. The OS registry can route work to them only after their repositories and runtime contracts are verified.

## 7. Release gates

| Gate | Required evidence |
|---|---|
| G0 Scope | Owner identity, repository ID, allowed action and pause check |
| G1 Inspect | Default branch SHA, changed files, existing workflows and PR state |
| G2 Build | Feature branch, diff and source read-back |
| G3 QA | Exact test/build/security/link results |
| G4 Review | PR open, reviewer and risk notes |
| G5 Merge | Explicit owner approval and merge SHA |
| G6 Deploy/publish | Explicit authorization, successful workflow and target |
| G7 Verify | Live smoke test, canonical URL, timestamp and append-only record |

## 8. Non-goals and honest limits

This specification does not prove that the pipeline is implemented, that publisher credentials exist, that any third-party service is connected, or that a live publication succeeded. These remain `NOT TESTED` until exercised against the real service with authorized credentials and post-action verification.
