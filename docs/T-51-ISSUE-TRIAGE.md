# T-51 — Issue Triage

## Scope

T-51 adds deterministic, explainable triage suggestions to the existing offline-first TRTT Issue Radar. It analyzes only issue records already present in a user-selected GitHub JSON export.

## Rules

- P0: explicit critical/blocker labels.
- P1: explicit high/urgent/security labels or selected security-risk title phrases.
- P2: explicit medium/bug/defect labels or bug/crash/regression/broken title phrases.
- P3: explicit low/enhancement/feature/documentation labels.
- Untriaged: no recognized signal.
- Pull requests: priority not applicable.

The output includes a category, a short reason and `needsHumanReview=true`. Results sort by suggested priority, then most recently updated. Users can filter by priority.

## Safety boundary

- No network calls, GitHub API calls, tokens, credentials, or account connection.
- No issue/PR mutation, label changes, assignment, closure, comment, or automatic action.
- The heuristic is not an authoritative severity assessment. A maintainer must review every suggestion.
- Ambiguous issues remain Untriaged rather than receiving an invented priority.
- The existing 5 MB local file limit remains.

## Verification

Automated tests are defined in `tests/test_issue_radar.mjs` and run by the existing Product Factory CI workflow. Passing CI proves deterministic code behavior only; live GitHub integration and production operation are not part of this trigger.
