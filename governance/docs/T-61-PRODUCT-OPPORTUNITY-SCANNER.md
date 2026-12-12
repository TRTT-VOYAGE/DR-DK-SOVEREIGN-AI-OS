# T-61 — Product Opportunity Scanner

## Purpose
Provide a deterministic, explainable first-pass score for product ideas using six explicit dimensions. The scanner helps compare candidates; it does not perform live market research or prove demand.

## Contract
Import `scoreProductOpportunity` from `agent-bridge/product-opportunity-scanner.mjs`.

Required inputs:
- Product title, problem statement, target user and intended outcome.
- Six ratings from 1 to 5, each with a substantive rationale and evidence IDs.
- Optional evidence records with unique IDs, supported evidence types, a finding, an observation date and optional HTTPS source URL.

## Weighted score
| Dimension | Weight |
|---|---:|
| Pain severity | 20% |
| Problem frequency | 15% |
| Willingness to pay | 20% |
| Audience reachability | 10% |
| Competitive gap | 15% |
| Build feasibility | 20% |

Each rating contributes `rating × weight ÷ 5` points to a 0–100 score.

## Decision labels
- `HOLD_FOR_EVIDENCE`: fewer than four of six dimensions have at least one linked evidence record.
- `VALIDATION_CANDIDATE`: score is at least 70 and at least four dimensions are evidence-backed.
- `RESEARCH_FURTHER`: score is 55–69 and at least four dimensions are evidence-backed.
- `LOW_PRIORITY`: score is below 55 and at least four dimensions are evidence-backed.

A decision is a triage result only. Every successful result explicitly states `marketValidation=NOT_ESTABLISHED` and `evidenceVerification=USER_SUPPLIED_NOT_INDEPENDENTLY_VERIFIED`.

## Safety and limitations
- Pure local calculation; no network calls, AI model invocation, credentials, database writes, repository writes or external service calls.
- Evidence URLs must use HTTPS. The module validates URL shape, not whether a source exists or supports the supplied finding.
- Ratings and rationales are supplied by the caller and remain subjective. Evidence freshness is recorded but not independently judged.
- This is not a market-research engine, competitor crawler, financial forecast or automated build authorization.
- No idea is marked validated, approved, ready to launch or production-ready by this score.

## Test
`node --test tests/test_product_opportunity_scanner.mjs`
