# T-51 — Deterministic Issue Triage

## Scope

T-51 adds explainable, deterministic priority suggestions to the offline-first TRTT Issue Radar. It processes only a GitHub Issues JSON export selected by the operator.

## Classification

| Priority | Signals | Meaning |
|---|---|---|
| P0 | Explicit critical/blocker labels | Immediate maintainer attention |
| P1 | Explicit high/urgent/security labels or selected security-risk phrases | Prompt maintainer review |
| P2 | Explicit medium/bug/defect labels or bug/crash/regression/broken title phrases | Normal defect queue |
| P3 | Explicit low/enhancement/feature/documentation labels | Planned or lower-priority work |
| Untriaged | No recognized signal | Maintainer classification required |
| N/A | Pull request record | Not issue-prioritized |

The classifier reports a short rationale and always sets `needsHumanReview=true`. These heuristics are queue suggestions, not a severity assessment or SLA.

## Safety and privacy

- Offline processing only; no GitHub API calls or credentials.
- No automatic label application, issue edits, comments, assignment, or closure.
- Pull requests are explicitly excluded from issue-priority scoring.
- Unrecognized/ambiguous issues remain Untriaged.
- Existing JSON export size limit and HTTPS-only external links remain.
- The owner/maintainer remains responsible for every triage decision.

## Verification

- Automated tests are run by the existing Product Factory CI workflow via `node --test tests/test_issue_radar.mjs`.
- Live GitHub issue mutation, automatic labeling, and production operation are intentionally NOT TESTED and are not part of this trigger.
