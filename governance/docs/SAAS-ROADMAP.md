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


## 2026-12-03 — TRTT Issue Radar MVP selected

- **Problem:** Owners managing multiple GitHub repositories need a quick, low-friction view of exported issue and pull-request queues without granting a tool account access or exposing API credentials.
- **Target user:** TRTT repository owner and maintainers reviewing GitHub JSON exports.
- **MVP:** Local JSON import, issue/PR classification, open/closed summary, search, type/state filters, and safe HTTPS-only issue links.
- **Repository:** `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`, `apps/workspaces/developer-tools/trtt-issue-radar/`.
- **Privacy:** File processing stays in the browser; no network calls, tokens, cookies, or tracking.
- **Limitations:** Static/offline export viewer only; it does not fetch live GitHub data or change issue/PR state.
- **Status:** Implemented on feature branch; CI and owner review pending.


## 2026-12-03 — Daily SaaS Factory completion correction

- Issue #91 is completed by the TRTT Issue Radar MVP, not by the Racing profile enhancement.
- PR #230 was merged by the repository owner; Product Factory CI run 47046291361 completed SUCCESS, and issue #91 was subsequently closed by github-actions[bot].
- The earlier “CI and owner review pending” status for Issue Radar is superseded by this verified merge and CI result.

## 2026-12-03 — Active Racing workspace enhancement

- Personal Race Records & Recent History is a separate enhancement in apps/workspaces/games-simulation/trtt-world-racing/.
- Feature-branch CI run 47046725558 passed 23/23 tests.
- Local-storage-only; not deployed and not counted as a separate Daily SaaS MVP.
