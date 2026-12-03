# DR-DK SaaS Roadmap

**Project:** DR-TRTT-OPS-001  
**Operating rule:** One distinct, useful SaaS MVP per scheduled build cycle. Quality and verification take priority over the daily target.

## Current inventory

| Product / initiative | Evidence | Roadmap treatment |
|---|---|---|
| DR-DK Project Spawner MVP | Existing repository history includes merged PR #22 (2026-11-29). | Existing capability; inspect before proposing overlapping work. |

The existence of a merged PR is not proof of current production readiness. Re-test before relying on any feature.

## Selection queue

No new daily SaaS idea is pre-approved by this setup change. For each cycle:

1. Inspect accessible repositories, existing products, open PRs, and this roadmap.
2. Identify a concrete user problem and target audience.
3. Search for duplicate implementations.
4. Score feasibility, usefulness, free-tier viability, maintenance cost, and privacy risk.
5. Record the selected idea here before implementation.
6. Build one focused MVP, test it, document limitations, and submit a feature-branch PR.

## Candidate status template

| Date selected | Product idea | Problem / target user | Priority | Status | Repository / PR |
|---|---|---|---|---|---|
| — | No new candidate selected yet | Selection happens during a daily build cycle | — | NOT STARTED | — |

## Definition of done

- Working core feature, not a mockup-only demo.
- Responsive mobile interface.
- Input validation and useful error states.
- No hardcoded secrets or unnecessary personal-data collection.
- Free/open-source dependencies and free service tiers only.
- Setup, usage, testing, and limitations documented.
- Available tests run and results recorded.
- Changes read back from GitHub.
- Feature branch and PR created for owner review.

## Automation boundary

The workflow at .github/workflows/daily-saas.yml schedules a dated GitHub issue as a daily work-queue trigger. It does **not** generate source code, run product tests, or deploy an application. Full unattended SaaS creation requires a separately reviewed build runner and explicitly configured credentials; no secret is assumed to exist.

## Append-only update rule

Add new decisions and product entries below. Do not erase prior roadmap history. Correct mistakes with a dated clarification.


## 2026-12-03 — Daily build selection clarification (#91)

- **Selected work:** TRTT World Racing — Personal Race Records & Recent History.
- **Problem / target user:** Local drivers can see aggregate race totals but cannot review recent sessions or compare their fastest and cleanest runs.
- **MVP:** Add a responsive driver-profile summary and five-result local history using the existing browser save; no new account fields, tracking, backend, or external service.
- **Workspace:** `products/trtt-world-racing/` in this OS repository; this is a product-workspace increment, not a production release or a change to the separate Racing repository.
- **Status:** Implemented on `feature/resolve-open-issues-20261203`; automated CI and owner review pending.
- **Limitations:** History is local to the current browser/device and is not included in cloud backup/restore. Production deployment and physical-device QA are not performed.
