# DR-DK — Automated GitOps & Headless AI Content Pipeline

**Project:** DR-TRTT-OPS-001  
**System:** DR-DK SOVEREIGN AI OS 👑💎  
**Status:** Governance and implementation specification; automation is not yet enabled end-to-end.  
**Owner authority:** Abu Taher / DIAMOND RAJA

## 1. Purpose

Define two connected but separately permissioned capabilities:

1. **Automated GitOps:** receive a governed work request, inspect the target repository, prepare a scoped change on a feature branch, run checks, and open or update a pull request for owner review.
2. **Headless AI-powered content pipeline:** transform an approved content brief into structured, reviewable content artifacts, validate them, and prepare publication packages without requiring a graphical editor.

DR-DK is the control plane. Product repositories and content destinations remain independent systems with their own data, credentials, permissions, histories and release rules.

## 2. Non-negotiable governance

- Never write directly to a protected/default branch.
- Never merge a pull request without explicit owner approval for that merge.
- A trigger, GitHub star, issue comment, label or generated plan is not merge approval.
- A star is a discovery/bookmark signal only. Star-to-build automation requires an explicit repository allowlist and opt-in policy before any write action.
- Do not modify third-party repositories or upstream projects. Use them for research only; respect licences and attribution.
- Do not delete, rename, transfer, archive or change repository visibility as an automated side effect.
- Never expose tokens, secrets, private prompts, personal data or raw media in logs, commits, issues or generated content.
- External publication, paid-provider provisioning, billing changes, DNS changes and production deployment require separate explicit authorization.
- Every run must report evidence and distinguish PASS, FAIL, NOT TESTED, TODO, BLOCKED and NOT VERIFIED.

## 3. GitOps execution lifecycle

`INTAKE → POLICY_CHECK → INSPECT → PLAN → BRANCH → IMPLEMENT → TEST → REVIEW_PACKAGE → PR_OPEN → OWNER_REVIEW → OWNER_MERGE`

### Stage contracts

| Stage | Required behavior | Evidence |
|---|---|---|
| INTAKE | Capture request ID, requester, target repo/ref, scope and acceptance criteria | Immutable run record |
| POLICY_CHECK | Verify repo ownership/allowlist, opt-in, allowed paths and action permissions | Policy decision |
| INSPECT | Read repository instructions, branch state, relevant files and current checks | Inspection summary + source refs |
| PLAN | Produce a bounded change plan and identify destructive/external actions | Plan artifact |
| BRANCH | Create or reuse a task-specific feature branch | Branch name + base/head SHA |
| IMPLEMENT | Change only approved scope; no secrets or unrelated files | Commit list + changed paths |
| TEST | Run relevant deterministic tests and security/static checks | Workflow run IDs, logs, test totals |
| REVIEW_PACKAGE | Summarize diff, risks, limitations and rollback | Review report |
| PR_OPEN | Create/update PR; never merge | PR URL + live state |
| OWNER_REVIEW | Wait for human review and explicit merge authorization | Review/approval record |
| OWNER_MERGE | Owner-controlled action only | Merge SHA, if owner performs it |

A failed or ambiguous policy check must stop before repository mutation. A missing CI result is NOT VERIFIED, not PASS.

## 4. Trigger model and safeguards

Supported future trigger sources may include an authenticated command, approved GitHub issue/comment command, scheduled queue item, or allowlisted webhook. Each trigger must be normalized into the same request schema.

Minimum request fields:

- `request_id`: unique stable identifier
- `target_repository`: exact owner/name
- `base_ref`: approved base branch
- `task_type`: inspect, build, test, docs, content-draft
- `scope`: explicit allowed paths or bounded product area
- `acceptance_criteria`: testable outcomes
- `approval_level`: read-only, branch-write, PR-create, publish, deploy
- `idempotency_key`: prevents duplicate execution

A GitHub star must never implicitly grant branch-write, PR-create, publish or deploy permissions. Star-to-SaaS intake is a separate opt-in feature: the owner first allowlists a repository and chooses whether the star only queues an inspection or may initiate a feature-branch build.

## 5. Headless content lifecycle

`BRIEF → POLICY_AND_RIGHTS_CHECK → RESEARCH → OUTLINE → DRAFT → FACT_CHECK → SEO_AND_ACCESSIBILITY → FORMAT → HUMAN_REVIEW → APPROVED_PACKAGE → PUBLISH`

### Content artifact contract

Every content job should retain:

- source brief and intended audience;
- content type, language, locale and target destination;
- source URLs/evidence and retrieval timestamp where research is used;
- factual claims mapped to evidence;
- rights/licence and attribution notes for supplied assets;
- generated title, summary, body, metadata and media manifest;
- human review status and reviewer identity;
- publication destination, scheduled time and final URL only after verified publication.

### Safety and editorial rules

- Draft-first by default. AI output is not automatically public.
- Do not invent quotes, statistics, credentials, product capabilities or source citations.
- Clearly label unsupported claims as TODO/NOT VERIFIED and omit them from publication.
- Preserve the approved TRTT public-news signature. Repository-governance hashtags are not appended to public news signatures.
- Respect copyright, image licences, platform policies and source word limits.
- Validate links, metadata, structured data, accessibility basics and language/locale before human review.
- Keep secrets and private account data out of prompts, generated artifacts and logs.
- Publishing is a separate permission from drafting. A successful content build does not authorize live publication.

## 6. Shared run ledger and observability

Each run should append a record containing request ID, actor, target, policy decision, branch/PR, commit SHAs, workflow IDs, test outcomes, artifact references, timestamps, failure class and final status.

Do not store secret values, raw access tokens, private media or sensitive prompt payloads. Use redacted identifiers and short retention for operational logs where appropriate.

Suggested metrics:

- trigger-to-policy latency;
- policy rejection and duplicate-trigger rate;
- branch/PR creation success;
- CI pass/fail and mean repair attempts;
- owner review time;
- draft acceptance/revision rate;
- publication failure rate;
- content correction/withdrawal rate.

## 7. Failure handling and recovery

- Retry only idempotent operations and only after classifying the failure.
- Use bounded retries with backoff; stop on permission, validation, policy or ownership errors.
- Never retry a failed write blindly if the resulting GitHub state is uncertain; read back first.
- Keep branch/PR changes auditable and reversible. Do not force-push shared branches.
- On a failed content validation, return the draft to revision; do not publish.
- If a publication API times out, verify destination state before retrying to avoid duplicate posts.

## 8. Implementation phases

1. **Specification and policy tests:** define schemas, allowlists, permission levels, idempotency and audit records.
2. **Read-only GitHub inspector:** gather repository instructions, branch state and CI evidence without writes.
3. **Feature-branch GitOps worker:** implement approved file changes, run checks and open PRs; no merge permission.
4. **Headless content draft builder:** generate structured Markdown/HTML packages and evidence manifests; no publish permission.
5. **Human approval adapters:** explicit review/approval records for merge and publication.
6. **Optional integrations:** isolated deployment and publishing adapters, each separately permissioned and tested.

## 9. Current implementation status

This document defines the intended contracts. It does **not** prove that an autonomous worker, webhook listener, queue, star event consumer, cross-repository dispatcher, headless content generator, publishing adapter, secrets manager or production service is deployed.

Existing DR-DK Product Factory v1 is a deterministic local pipeline for brief validation, planning, scaffolding, verification and ZIP packaging. It does not call external services or write to GitHub. See `docs/PRODUCT-FACTORY-PIPELINE-V1.md`.

## 10. Acceptance gates before calling this operational

- [ ] Request schema and policy decision tests pass.
- [ ] Repository ownership and opt-in are checked before any write.
- [ ] Duplicate triggers are idempotently rejected or reused.
- [ ] Read-only inspection is proven against a test repository.
- [ ] Feature-branch worker creates a bounded diff and opens a PR.
- [ ] Worker cannot merge or write to default branches.
- [ ] CI evidence and run ledger are attached to the PR.
- [ ] Content builder emits structured draft plus source/evidence manifest.
- [ ] Human approval is required before publication.
- [ ] Failure, timeout, rollback and duplicate-publication tests pass.
- [ ] Security review confirms least privilege and secret redaction.

**Release rule:** Until these gates are demonstrated by code, tests and live read-back, report the GitOps and headless content pipeline as SPECIFIED / IN PROGRESS, not operational.
