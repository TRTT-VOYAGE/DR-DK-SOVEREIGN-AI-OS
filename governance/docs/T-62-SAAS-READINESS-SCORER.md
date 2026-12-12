# T-62 — SaaS Readiness Scorer

## Purpose
Evaluate a supplied SaaS readiness dossier with a deterministic 0–100 score, evidence links, hard gates and conservative maturity stages. This is a review aid, not a certification or launch approval.

## Weighted dimensions
| Dimension | Weight | Expected evidence examples |
|---|---:|---|
| Product definition | 10 | Reviewed requirements, target user and acceptance criteria |
| Core functionality | 20 | Reproducible feature or acceptance tests |
| Automated testing | 15 | Successful relevant CI/test run |
| Security and privacy | 15 | Security/privacy review and remediation record |
| Deployment and operations | 15 | Deployment record and live smoke test |
| Observability and support | 10 | Health checks, alert exercise, support/incident runbook |
| Documentation and accessibility | 5 | Setup/usage/limitations and accessibility review |
| Recovery and data portability | 10 | Backup restore and export/recovery exercise |

A dimension earns its full weight only when its supplied status is `PASS`; `FAIL`, `BLOCKED` and `NOT_TESTED` earn zero and remain visible as blockers. A PASS requires at least one linked evidence record.

## Maturity stages
- 0–39: `NOT_READY`
- 40–59: `PROTOTYPE`
- 60–74: `INTERNAL_ALPHA`
- 75–89: `PRIVATE_BETA`
- 90–100 without all hard gates: `RELEASE_CANDIDATE`
- 90–100 with all five hard gates: `PRODUCTION_READINESS_REVIEW`

The five hard gates are automated testing, security/privacy, deployment/operations, observability/support, and recovery/data portability. Even the highest stage only means submit the dossier for independent review. `launchAuthorized` and `deploymentAuthorized` are always `false`.

## Evidence contract
Each evidence record has a unique safe ID, supported kind, provenance label, finding, ISO calendar observation date and inspectable artifact reference. Optional source URLs must use HTTPS. Every dimension has a status, a substantive rationale and evidence IDs.

Evidence and provenance are supplied by the caller. The module validates structure and references only; it does not fetch artifacts, inspect CI, verify URLs, confirm runtime state or independently validate reviewer identity. Results always say `CALLER_SUPPLIED_NOT_INDEPENDENTLY_VERIFIED` and `NOT_INDEPENDENTLY_ESTABLISHED`.

## Safety boundary
Pure deterministic calculation. No network, model invocation, credentials, database writes, repository mutations, product approval, launch authorization or deployment.

## Test
`node --test tests/test_saas_readiness_scorer.mjs`
