# TRTT Voyage — 11-Repository Security & Quality Blueprint

**Programme:** DR-TRTT-OPS-001  
**Control plane:** DR-DK SOVEREIGN AI OS 👑💎  
**Owner:** Abu Taher / DIAMOND RAJA  
**Blueprint version:** 1.0  
**Status:** PROPOSED STANDARD — adoption and enforcement must be verified repository by repository  
**Inventory basis:** GitHub metadata read on 2026-12-07; exact owner, repository ID, visibility, default branch and archive/fork state checked.

## 1. Purpose and security promise

This blueprint defines one common security and engineering-quality floor for the 11 core TRTT repositories while preserving their separate histories, purposes, release paths and public/private boundaries.

It is a governance and implementation target, **not a security certification**. A policy written here does not mean branch protection, secret scanning, dependency alerts, CI, encryption, backups or runtime controls are already enabled. Each control must be inspected and tested in its own repository.

**Non-negotiable principles**
- Truth and evidence before claims; report PASS, FAIL, NOT TESTED, NOT VERIFIED, BLOCKED or WAITING_FOR_OWNER.
- No direct writes to main; use scoped feature branches and pull requests.
- No automatic merge, production deployment, external publication, DNS/billing change, secret rotation or destructive action without the required separate Owner authorization.
- Least privilege by default; deny by default when identity, ownership, approval or scope is ambiguous.
- Never put credentials, recovery codes, private keys, session cookies or secret values in Git, issues, PRs, logs, artifacts or public content.
- Public repositories must never receive private vault, backup or ideas-godown data.
- Keep all 11 repositories independent. The OS may coordinate reviewed work; it must not silently copy, merge or flatten their histories.

## 2. Verified 11-repository inventory

All 11 repositories were resolved from live GitHub metadata on 2026-12-07. The owner login is TRTT-VOYAGE, default branch is main, and each is reported as non-fork and non-archived in the observed metadata.

| # | Repository | Repository ID | Visibility | Primary role | Security / quality priority |
|---:|---|---:|---|---|---|
| 1 | [TRTT-Voyage-Publishing-Website](https://github.com/TRTT-VOYAGE/TRTT-Voyage-Publishing-Website) | 1397728099 | Public | Website, publishing and content delivery | Content integrity, web security, accessibility, SEO correctness |
| 2 | [DR-DK-SOVEREIGN-AI-OS](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS) | 1475803227 | Public | Governance, GitOps and orchestration control plane | Policy enforcement, identity, task isolation, auditability |
| 3 | [TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-) | 1471727658 | Public | Owner-facing command and operations interface | Authentication boundaries, XSS/CSRF defence, safe controls |
| 4 | [TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-) | 1474749756 | Public | Learning journal and educational material | Accuracy, attribution, privacy, accessible learning UX |
| 5 | [DR-DK-SAAS-NEW](https://github.com/TRTT-VOYAGE/DR-DK-SAAS-NEW) | 1475402329 | Public | SaaS / free-tools portfolio | Input validation, privacy-by-design, dependency and API safety |
| 6 | [ABU-TAHER](https://github.com/TRTT-VOYAGE/ABU-TAHER) | 529331693 | Public | Founder profile and professional evidence | Personal-data minimization, claim accuracy, link integrity |
| 7 | [DK-IDEAS-GODOWN](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN) | 1474891277 | Private | Confidential ideas and product research | IP confidentiality, classification, controlled promotion |
| 8 | [TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT) | 1471738231 | Private | Private continuity and reference vault | Highest confidentiality, access review, integrity and recovery |
| 9 | [TRTT-VOYAGE-ALL-BACK-UP](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-ALL-BACK-UP) | 1471725091 | Private | Backup and recovery copies | Restore integrity, retention, access separation, no secret dumping |
| 10 | [The-Rules](https://github.com/TRTT-VOYAGE/The-Rules) | 1487013965 | Public | Owner-authored principles and governance source | Provenance, change review, version history, policy consistency |
| 11 | [TRTT-Python-100](https://github.com/TRTT-VOYAGE/TRTT-Python-100) | 1487214107 | Public | Python learning and engineering lab | Reproducible examples, safe code, automated tests and dependency hygiene |

**Inventory boundary:** this is the 11-repository core set, not a claim that the GitHub account contains only 11 repositories. Repository metadata does not prove that any application or cross-repository integration is operational.

## 3. Data classification and trust boundaries

| Class | Examples | Allowed handling |
|---|---|---|
| Public | Published pages, public source, approved profile facts, public rules | May enter public repos after licence, privacy, factual and Owner/editorial review |
| Internal | Non-sensitive architecture, task metadata, non-secret CI receipts | Store in the appropriate project repo; disclose only what the task requires |
| Confidential | Unreleased ideas, drafts, private planning, personal working notes | Private repositories only; no public issue, artifact, README or public workflow output |
| Restricted secret | Tokens, private keys, passwords, recovery codes, session cookies | Approved secret manager / GitHub Actions secrets only; never commit or log them |

**Special handling**
- Private GitHub visibility is not equivalent to encrypted secret storage or a password manager.
- The Private Vault and Backup repositories must not become repositories for raw credentials, recovery codes or private keys. Keep those in an appropriate dedicated secret manager or offline secure storage.
- Backups must preserve confidentiality and integrity; a second copy of exposed secrets is not a security control.
- No private file or data may be promoted to a public repository without explicit Owner review of the exact paths and content.

## 4. Mandatory security baseline — all 11 repositories

### 4.1 GitHub identity and repository governance
- Resolve repository by exact owner/name **and immutable repository ID** before automation; reject aliases and unexpected owner changes.
- Verify default branch, visibility, fork/archive state and actor permissions before writes.
- Require feature branch + PR; restrict direct pushes to the default branch.
- Enable branch protection or rulesets where supported: required PR review, required status checks, stale approval dismissal when appropriate, conversation resolution, and force-push/deletion restrictions.
- Add a CODEOWNERS file for sensitive paths and require Owner review for policy, workflow, security, registry, vault and release-control changes.
- Review collaborators and GitHub App installations periodically; remove unused access through an Owner-controlled process.
- Require 2FA/passkeys for human accounts where available; do not assume this is enabled until account settings are inspected.

### 4.2 Secrets and sensitive data
- Use least-privilege GitHub App installation tokens or narrowly scoped service credentials; prefer short-lived credentials and OIDC over long-lived cloud keys when supported.
- Set workflow permissions to contents: read by default; add only the exact write permission required by a workflow.
- Never interpolate untrusted issue/comment/PR text directly into shell commands, workflow expressions or executable code.
- Enable secret scanning and push protection where available; scan current history and remediation scope before claiming historical cleanliness.
- Redact sensitive values from logs, errors, test fixtures and artifacts. Test redaction using synthetic canary values.
- Rotate exposed credentials at the issuing service; do not rewrite history or delete evidence without a separate approved incident plan.

### 4.3 Supply-chain and dependency security
- Pin third-party GitHub Actions to reviewed full commit SHAs; document the upstream source and update process.
- Review dependency manifests and lockfiles; use Dependabot alerts/updates or an equivalent maintained process where supported.
- Run language-appropriate dependency vulnerability checks; review transitive dependencies and licence changes.
- Generate an SBOM for release artifacts where the build system supports it; retain provenance and artifact hashes.
- Do not download and execute arbitrary scripts, binaries, Actions or Godown modules without source, licence, integrity and security review.

### 4.4 Application and workflow security
- Validate and bound all external inputs; enforce safe path handling and prevent path traversal.
- Escape untrusted output; use context-appropriate HTML/JS/URL encoding and a restrictive Content Security Policy for browser apps.
- Apply authentication, authorization, CSRF protection, secure cookie settings, rate limits and audit events to state-changing web endpoints where applicable.
- Prevent SSRF: allowlist destinations, reject private/link-local metadata ranges and validate redirects for server-side fetches.
- For AI features, treat prompts, documents, web pages and issue text as untrusted data; separate instructions from retrieved content and never let model output authorize privileged actions.
- Use explicit allowlists and idempotency keys for cross-repository dispatch. A star, comment, label, button or workflow dispatch is not permission to merge, publish or deploy.
- Keep public and private workflows, artifacts, caches and logs isolated.

### 4.5 Incident response and recovery
- Maintain a repository-specific SECURITY.md with a private vulnerability reporting route; do not invite exploit details into public issues.
- For suspected exposure: contain/revoke at the source, assess affected commits and artifacts, rotate credentials, verify remediation and record a redacted incident timeline.
- Backups require integrity checks and periodic restore drills to an isolated destination. A successful backup job alone is not proof of recoverability.
- Preserve audit history and append corrections; never hide a failed check by deleting its evidence.

## 5. Engineering quality baseline — all applicable repositories

### 5.1 Pull-request quality gates
1. Formatting and linting for the repository's actual languages.
2. Syntax/build validation for changed code and configuration.
3. Unit tests for deterministic logic; integration tests for service boundaries using isolated fixtures.
4. Security checks: dependency audit, secret scan, static analysis and workflow permission review.
5. Link/path validation for documentation and local navigation.
6. Accessibility checks for user-facing web interfaces.
7. Diff review for scope, generated files, licences, secrets and unintended changes.
8. Read-back of every changed file from the exact PR head.
9. Exact-head CI evidence; checks from an earlier commit do not validate a later PR head.

### 5.2 Quality targets
- New critical business/security logic: target at least 80% line coverage where coverage measurement is meaningful; branch coverage for authorization, validation and failure paths. Do not inflate coverage with trivial tests.
- No new known critical/high dependency vulnerability without a documented, time-bounded Owner-approved exception and compensating control.
- Public web interfaces: target WCAG 2.2 AA for core journeys; test keyboard navigation, focus visibility, labels, contrast and mobile layouts.
- APIs: validate request/response schemas, authentication, authorization, error handling, rate limits and idempotency.
- Content: verify factual claims against cited evidence, check link destinations, rights/attribution, metadata, language and accessibility before publication.
- Documentation: every operational claim must point to a workflow, test, source file, live check or explicit NOT VERIFIED status.
- Performance budgets must be set from measured baselines; do not invent a score or claim a Core Web Vitals pass without field/lab evidence.

### 5.3 Evidence record
Every PR or release report should record:
- repository name and immutable ID;
- branch, base SHA, head SHA and changed paths;
- risk/data classification and policy decision;
- exact test/security commands and exit status;
- workflow run IDs and artifact references;
- review/approval and merge status;
- deployment/publication status separately from CI;
- limitations, rollback/recovery path and next owner action.

## 6. Repository-specific controls and acceptance gates

| Repository | Additional mandatory controls | Minimum acceptance evidence |
|---|---|---|
| Publishing Website | Sanitize CMS/content input; CSP and secure headers; validate embeds and external links; protect analytics/privacy; no auto-publish from an unreviewed draft | Build/link checks; XSS regression tests for dynamic content; accessibility smoke test; preview reviewed before publication |
| DR-DK OS | Exact-ID allowlist; policy-as-code; task isolation; idempotency; bounded retries; untrusted text never becomes shell; append-only audit; separate merge/publish/deploy approvals | Policy unit tests; negative authorization tests; duplicate-trigger test; workflow permission audit; exact-head CI; live integration tested separately |
| Command Center | Never expose service tokens in browser bundles; authenticate privileged actions; CSRF/XSS protections; safe confirmation for destructive controls; mobile/keyboard accessibility | Static bundle secret scan; authorization and CSRF tests; keyboard smoke test; UI action maps to a tested backend contract |
| Learning Journey | Verify educational claims and code examples; cite sources; honour image/font/code licences; minimize learner data; accessible reading/navigation | Example-code tests; source/link checks; licence review; accessibility review of core reading journey |
| DR-DK SaaS | Per-tool input/output limits; offline-first claims tested offline; no tracking claim validated against network traffic; isolate tool state; safe file import/export | Unit and browser tests per tool; privacy/network inspection; dependency audit; schema validation; no unsupported zero-tracking claim |
| ABU-TAHER | Publish only Owner-approved professional facts; remove private contact/address/identifiers; verify CV and achievement claims; avoid exposing private project data | Link checker; claim-to-evidence review; metadata/privacy review; accessibility and mobile profile check |
| Ideas Godown | Private-only by default; classify each item; no public mirrors or public CI artifacts; promotion requires path-level Owner review and licence/IP check | Access review; secret scan; promotion manifest with exact source paths and approved destination; no private data in public diff |
| Private Vault | Strictest access tier; no credentials/recovery codes/private keys in Git; encrypt approved sensitive files before storage if retention is necessary; audit access and verify integrity; separate recovery keys | Access review evidence; encryption/key-handling review; secret scan; checksum/integrity test; isolated restore drill; public exposure check |
| All Back-Up | Private-only; immutable/versioned backup where supported; source-to-backup manifest; checksum verification; retention and restore procedure; never sync secrets blindly | Scheduled backup evidence; checksum comparison; isolated restore test; documented RPO/RTO chosen by Owner; backup access review |
| The-Rules | Preserve Owner-authored source and attribution; policy changes via reviewed PR; keep historical versions; reconcile OS copies without silently changing source meaning | Provenance check; policy consistency review; Markdown/link check; Owner review for rule changes; OS sync PR evidence |
| TRTT-Python-100 | Reproducible Python environment; pin dependencies; avoid unsafe eval/dynamic execution; safe subprocess/path handling; test examples and expected outputs | pytest suite; ruff lint/format; type checking where adopted; dependency audit; example execution in clean environment |

## 7. Repository onboarding and rollout sequence

**Phase 0 — Baseline discovery (read-only)**
- Inspect repository metadata, files, Actions, branch protection/rulesets, CODEOWNERS, SECURITY.md, dependencies, tests, secret-scanning configuration and recent failures.
- Record each control as PASS / FAIL / NOT TESTED / NOT VERIFIED. Do not infer settings from README badges.
- Prioritize private repositories and the OS control plane for access/data-boundary review.

**Phase 1 — Minimum safe defaults**
- Add or repair SECURITY.md, CONTRIBUTING.md, CODEOWNERS and a minimal PR CI workflow where missing.
- Set least-privilege workflow permissions and default-branch protection through Owner-reviewed settings.
- Enable available secret/dependency scanning and resolve confirmed findings.
- Add formatting, syntax, unit and link checks appropriate to each repository.

**Phase 2 — Repository-specific hardening**
- Apply the controls in Section 6, with a separate scoped PR per repository or one explicitly coordinated PR only where repository permissions and review boundaries support it.
- Do not copy a generic workflow blindly across unlike repositories.

**Phase 3 — Operational proof**
- Run exact-head CI; perform negative authorization tests; verify branch protections and secret/dependency controls from live GitHub settings.
- Test real service integrations separately from mocks and fixtures.
- Perform a private-vault/backup restore drill in an isolated target before claiming recoverability.

**Phase 4 — Continuous assurance**
- Monthly access/dependency review; quarterly recovery exercise; review every high-impact workflow permission change.
- Track vulnerabilities, remediation age, flaky tests, escaped defects, failed releases and restore success.
- Keep exceptions time-bounded, documented and Owner-approved.

## 8. Release gates

A repository is **SECURITY BASELINE PASS** only when its required settings and checks are live and evidence has been read back. A documentation file alone is not enough.

A repository is **QUALITY GATE PASS** only when its required tests/checks run on the exact candidate commit and pass.

A repository is **RELEASE READY** only when both gates pass, required Owner approval is recorded, and any deployment/publication has its own verified release evidence.

Any missing control is NOT TESTED or NOT VERIFIED—not PASS. Any failed control is FAIL until remediated and retested.

## 9. Current evidence and limitations

- GitHub metadata for all 11 repositories: **PASS** for exact owner, repository ID, public/private visibility, main default branch, fork=false and archived=false as observed on 2026-12-07.
- Repository README files were inspected to identify roles and current stated boundaries.
- The OS repository already contains docs/SECURITY-BASELINE.md; it explicitly says this document does not prove controls are enabled.
- Branch protection/rulesets, CODEOWNERS enforcement, secret scanning/push protection, Dependabot state, 2FA, full history scans, CI quality gates and recovery drills across all 11 repositories: **NOT VERIFIED by this blueprint**.
- Application penetration tests, full SBOM coverage, live service integration and restore testing: **NOT TESTED by this documentation change**.
- This PR changes only the central OS blueprint, its README index and append-only OS memory. It does not change settings or source code in the other ten repositories.

## 10. Governance

The Owner retains final authority. Diamond King may prepare scoped changes and evidence packages under the Owner's direction, but must not bypass repository protections or approval boundaries. The 11 repositories remain separate products and records under one shared policy floor—not one merged repository.

**Acceptance rule:** approve the blueprint first; then run the read-only baseline audit, prioritize remediation from measured risk, and open reviewed PRs for each repository's actual gaps.
