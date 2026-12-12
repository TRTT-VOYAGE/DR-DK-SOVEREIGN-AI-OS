# TRTT Issue Radar

An offline-first GitHub issue and pull-request triage tool. Load a GitHub Issues API JSON export to summarize, search, filter and apply transparent priority suggestions to the queue.

## Run

Open `index.html` in a modern browser, choose a JSON export, and use the search/type/state/priority filters.

Accepted input:
- A JSON array of GitHub issue objects.
- An object with an `items` array containing GitHub issue objects.

GitHub pull requests are recognized by the presence of the `pull_request` property.

## Triage rules

- P0: explicit critical/blocker labels.
- P1: explicit high/urgent/security labels or selected security-risk title phrases.
- P2: explicit medium/bug/defect labels or bug/crash/regression/broken title phrases.
- P3: explicit low/enhancement/feature/documentation labels.
- Untriaged: no recognized signal; maintainers must classify it.
- Pull requests: priority is not applicable.

Rules are deterministic and intentionally conservative. Every suggestion sets `needsHumanReview=true`; the app never changes GitHub labels, closes issues, edits PRs, or makes network requests. Suggestions are not severity determinations and must be reviewed by a maintainer.

## Privacy and limitations

- The selected file is read locally in the browser; it is not uploaded.
- No API token, network request, account connection, cookies or tracking are used.
- Maximum file size is 5 MB.
- The tool only analyzes records present in the selected export. It does not fetch live GitHub data, infer missing records, or close issues/PRs.
- Unknown states remain visible as `unknown`; malformed non-object rows are ignored.
- External links are rendered only for valid HTTPS URLs.

## Tests

Run `node --test tests/test_issue_radar.mjs` from the repository root.
