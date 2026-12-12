# DR-DK GitOps + Headless Master Blueprint v2

**Owner:** Abu Taher  
**Control plane:** DR-DK SOVEREIGN AI OS  
**Operating principle:** HUMAN LEADS. AI ASSISTS. GITHUB PROVES.  
**Status:** MASTER DESIGN · IMPLEMENTATION IS CAPABILITY-BY-CAPABILITY  
**Scope:** TRTT Voyage's Owner-designated repository portfolio; no third-party repository write access.

> This is the operating blueprint for turning the existing TRTT Voyage repository portfolio into a governed product and publishing system. It is not a claim that every adapter, integration, product, website route, translation or deployment is already live.

## Mission and outcome

Build a dependable system that can take a clear Owner request, identify the correct repository, inspect its real state, produce a bounded plan, implement on a feature branch, test, prepare one reviewable PR, and stop for Owner review. Separately, prepare researched and rights-checked content as structured drafts for human editorial approval. The public website should make verified products easy to discover and use.

The goal is not maximum automation at any cost. The goal is maximum useful delivery with minimum surprise, low operating cost, security, traceability and human control.

## Authority and non-negotiable boundaries

- Abu Taher is the human Founder/Owner and final decision-maker.
- The AI worker may inspect, plan, implement authorized scope, test, review and prepare PRs.
- The Owner reviews and merges PRs. No AI self-approval or merge.
- No direct writes to a default branch, force-push, branch deletion, history rewrite, repository deletion, transfer, archive or visibility change.
- No secret values in source, logs, prompts, issues, docs, memory or generated artifacts.
- No deployment, DNS, production configuration, billing, paid subscription, legal commitment or live publication without separate explicit Owner authorization.
- No cross-repository write fan-out. Every target requires exact identity, allowlist, capability contract and its own PR.
- Preserve existing source, history, licences, notices, provenance and backups.
- Fail closed when identity, permission, scope, tests or approval are ambiguous.

## Capability truth labels

| Label | Required evidence |
|---|---|
| PASS | The exact named test or operation ran and succeeded; link the run/result |
| FAIL | The exact named test or operation ran and failed |
| NOT TESTED | It was not run |
| NOT VERIFIED | Source/configuration exists but runtime behavior is not proven |
| BLOCKED | A concrete permission, dependency or Owner decision prevents progress |
| TODO | Work remains |
| WAITING FOR OWNER | Review, decision, merge or release authorization is required |

A workflow file, README, badge, mock, queued event, successful HTTP acceptance, preview URL or generated plan is not proof of completed business work or production readiness.

## 40 blueprint workstreams

These are 40 planning domains, not new trigger IDs and not an expansion of the canonical trigger registry.

### A. Governance and portfolio

1. **Owner authority:** maintain an explicit authority matrix for inspect, plan, branch-write, PR-create, merge, publish, deploy and destructive actions.
2. **Constitution:** resolve precedence across TheRules, this OS-AI repository, repository-specific instructions and current Owner instructions; stricter rules win.
3. **Portfolio registry:** use immutable GitHub repository IDs plus exact owner/name, default branch, visibility, archive/fork state and last verification date.
4. **Repository classification:** distinguish canonical first-party projects, private research, recovery copies, learning material, public distribution and third-party forks.
5. **Capability contracts:** every enrolled repo declares allowed task types, protected paths, required tests, risk tier, approver and release boundary.
6. **Task identity:** every task has a stable request ID, idempotency key, requester, target repo, base ref, scope, acceptance criteria and source references.
7. **Policy engine:** validate exact repository allowlist, task type, branch naming, path scope, approval level and global safety flags before mutation.
8. **Risk tiers:** classify read-only, low-risk documentation, code change, data migration, security, finance, legal, publishing and production operations.
9. **Human approval:** require explicit, task-bound Owner approval for protected actions; approvals cannot be inferred from stars, labels, comments or workflow dispatch.
10. **Audit and memory:** append redacted records containing task, repo ID, branch, commit, PR, checks, read-back, approval state and next action.

### B. GitOps execution

11. **Intake normalization:** normalize UI, issue, schedule and webhook requests into one validated task envelope.
12. **Read-only inspection:** collect repository instructions, relevant files, branch state, open PRs, CI and dependency metadata before proposing edits.
13. **Change planning:** produce a bounded file/action plan with dependencies, risks, acceptance criteria and rollback notes.
14. **Branch isolation:** create a task-specific feature branch from a freshly verified base SHA; never write to the default branch.
15. **Scoped implementation:** edit only approved paths; reject path traversal, unexpected files and unapproved generated artifacts.
16. **Deterministic testing:** select repository-native tests and static checks; record exact commands, versions, outcomes and skipped checks.
17. **Security and provenance:** scan changed files for secrets, unsafe workflow permissions, dependency risks, license notices and third-party source attribution.
18. **Diff and read-back:** inspect the complete PR diff and re-fetch every changed file from the branch before opening the PR.
19. **PR package:** create one focused PR per repository with purpose, scope, test evidence, risks, rollback and unverified items.
20. **Post-merge verification:** after the Owner merges, verify the default branch contains the merge commit and re-read the changed paths; production status remains a separate check.

### C. Headless content and publishing

21. **Editorial intake:** capture audience, content type, language, destination, brief, authoring constraints and intended publication window.
22. **Research provenance:** map factual claims to reliable sources and timestamps; distinguish direct observation, source statement and inference.
23. **Rights review:** record ownership/licence/attribution for text, images, video, audio, logos and datasets before packaging.
24. **Draft generation:** produce structured Markdown/HTML with title, summary, body, metadata, source list, media manifest and alt text.
25. **Fact and quality review:** check names, dates, links, claims, quotations, arithmetic, duplication, readability and editorial standards.
26. **SEO and schema:** validate titles, descriptions, canonicals, robots directives, Open Graph, JSON-LD and sitemap consistency; never promise rankings.
27. **Accessibility and media:** validate semantic headings, link text, alt text, contrast, keyboard use, responsive media and reduced motion.
28. **Human editorial gate:** mark content DRAFT → REVIEWED → OWNER_APPROVED → HANDOFF; only a separate authorized operation may publish.
29. **Publishing adapters:** isolate Blogger or other destination adapters; use least privilege, idempotency, dry-run, draft creation and read-back before any publication feature.
30. **Live publication proof:** require the real destination URL, verified content read-back, timestamp and Owner approval; a local export is not a published article.

### D. Website, products and operations

31. **Public hub:** make TRTTVOYAGE the clear public entry point while preserving each product repository's independent source, deployment and ownership.
32. **Information architecture:** prioritize visitor tasks—discover tools, explore travel/news, understand the brand, access learning and contact the project—over internal repository jargon.
33. **Design system:** use the Royal Diamond tokens, Space Grotesk/DM Sans, semantic components, consistent spacing, visible focus, readable contrast and 44px touch targets.
34. **Responsive quality:** test 360, 390, 768, 1024 and 1440px; support keyboard navigation, screen readers, reduced motion and low-bandwidth mobile use.
35. **Ten-language experience:** English canonical; Bengali, Italian, Arabic (RTL), Hindi, Spanish, French, German, Simplified Chinese and Japanese. Use stable locale paths, correct lang/dir, canonical/hreflang and human review for sensitive text.
36. **Technical SEO:** use crawlable links, unique metadata, canonical URLs, XML sitemap, robots rules, structured data and accurate status codes; indexing and ranking are measured, never assumed.
37. **SEO Spider Web:** begin read-only on explicitly allowlisted public domains; enforce robots/terms, rate limits, page/time/size caps, redirect/DNS revalidation and SSRF protections; report evidence per URL.
38. **Product factory:** discover existing working code first, then validate customer problem, provenance, MVP scope, data model, security, tests, support and operating cost before building.
39. **Market readiness:** verify the complete customer journey, privacy notice, terms, support, accessibility, pricing clarity, refund/cancellation path and production monitoring before launch.
40. **Reliability and learning:** maintain backups, restore drills, incident/rollback runbooks, service health, error budgets, customer feedback and dated improvement decisions.

## Canonical task lifecycle

`INTAKE → IDENTITY → POLICY → INSPECT → PLAN → OWNER SCOPE → FEATURE BRANCH → IMPLEMENT → TEST → SECURITY/PROVENANCE → DIFF REVIEW → READ-BACK → PR → OWNER REVIEW/MERGE → POST-MERGE VERIFY`

For content:

`BRIEF → RESEARCH → RIGHTS → DRAFT → FACT CHECK → ACCESSIBILITY/SEO → EDITORIAL REVIEW → OWNER APPROVAL → PUBLISH HANDOFF → LIVE READ-BACK`

These lifecycles are separate. A content approval is not a code merge approval; a code merge is not a production deployment approval.

## Target architecture

- **Control plane:** OS-AI owns policy, registry, task contracts, routing, evidence and release coordination.
- **Repository workers:** each repository remains independent and receives only an explicitly scoped task.
- **Execution adapters:** GitHub read/write operations are least-privilege and PR-first; no generic shell or unrestricted cross-repo executor.
- **Content pipeline:** structured draft artifacts and source manifests, isolated from production publishing credentials.
- **Public website:** a visitor-first hub that links to verified products and canonical destinations; no private repository names or internal control data.
- **Evidence ledger:** append-only, redacted task and release receipts with immutable commit/run references.
- **Observability:** clear status, timestamps, stale-data warnings, failure details and correlation IDs.

## Website quality contract

A world-class experience is a measured outcome, not a slogan. The hub should meet these release gates:

- Core visitor tasks work on mobile and desktop without dead-end or invented routes.
- Every active navigation item resolves to a verified destination; planned destinations are clearly labelled or hidden.
- No private repository, secret, personal record or internal-only operational detail is exposed.
- Performance is measured on representative mobile pages; optimize image weight, font loading, JavaScript and layout shift.
- Accessibility is tested with automated checks and keyboard/manual review; no single score replaces human testing.
- Search engine metadata, sitemap, canonical and hreflang are validated against actual published URLs.
- Ten locales are not marked complete until each translation exists, has correct direction/layout and has passed review.
- Product cards display accurate maturity: planned, implemented, tested, deployed or live-verified.
- Contact, privacy, terms, attribution and support information are easy to find.
- Production release requires Owner authorization, provider evidence, rollback plan and post-deploy smoke test.

## GitHub SEO Spider Web safety contract

The crawler must use an explicit domain allowlist and default to GET-only, read-only requests. It must block localhost, private, loopback, link-local and reserved IP ranges; revalidate DNS and redirects; reject credentials in URLs; cap depth, pages, body size, concurrency and total runtime; respect robots and applicable site terms; and never crawl authenticated/admin areas or bypass controls. It must not execute page scripts, download and run repositories, submit forms, change DNS, publish fixes or claim Google indexing. Findings must include URL, observation, timestamp, evidence, confidence, severity and verification state.

## Product selection and launch gates

Prioritize existing working assets over new scaffolding. Evaluate candidates using customer pain, user frequency, willingness-to-pay evidence, code completeness, licence/provenance, security, maintenance cost, time-to-value and distribution fit. EPM/ERP + CRM / SaaS Showroom remains a candidate direction until the source audit proves which existing application is closest to a useful MVP.

No product is LIVE until the production URL, core customer journey, data handling, error paths, support route and rollback are independently checked. No revenue, customer, traffic or ranking claim without corresponding evidence.

## 10 implementation slices for the first PR cycle

These are the initial implementation slices, not new trigger IDs:

1. Harden the existing task-envelope scope validator against unsafe path inputs.
2. Add negative tests for absolute paths, traversal, backslashes, empty entries and non-string scope values.
3. Preserve valid repository-relative directory scopes used by existing task contracts.
4. Keep policy evaluation fail-closed and side-effect-free.
5. Ensure no new runtime, external network call, credential or paid dependency is introduced.
6. Keep the existing control-plane CLI and audit ledger compatible.
7. Run the focused control-plane test suite.
8. Run the existing control-plane GitHub Actions validation workflow on the PR head.
9. Build the documentation strictly and read back all changed files.
10. Open one scoped PR; stop for Owner review and merge.

## Current implementation evidence and limits

The repository already contains a control-plane policy engine, append-only audit ledger, task intake CLI, code-change planner, capability evidence ledger, bounded simulation executor, trigger registry, GitHub Actions workflows and headless content contracts. This blueprint consolidates their intended role; it does not claim that they form a fully autonomous production service.

The current policy engine is a guarded intake layer, not a general-purpose code-writing agent. The bounded executor is explicitly simulation-only. GitHub Actions prove only the exact CI commands run. Production model invocation, autonomous cross-repository writes, live publishing, production deployment, complete ten-language website delivery and a production SEO crawler remain NOT VERIFIED unless separately evidenced.

## Change and release record

For every implementation PR, record:
- exact repository name and immutable ID;
- branch, base SHA and head SHA;
- changed paths and diff summary;
- test commands and workflow run URLs;
- security/provenance review;
- read-back result;
- risks and NOT TESTED / NOT VERIFIED items;
- Owner review and merge state;
- post-merge SHA and any separately verified runtime URL.

**Release principle:** Build useful things. Keep the Owner in control. Let GitHub prove what actually happened.
