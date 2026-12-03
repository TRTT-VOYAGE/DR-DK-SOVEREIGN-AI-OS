# TRTT Issue Radar

A small, offline-first issue and pull-request triage tool. Load a GitHub Issues API JSON export to count open issues, open pull requests and closed records, then search and filter the queue.

## Run
Open `index.html` in a modern browser, choose a JSON export, and use the search/type/state filters.

Accepted input:
- A JSON array of GitHub issue objects.
- An object with an `items` array containing GitHub issue objects.

GitHub pull requests are recognized by the presence of the `pull_request` property.

## Privacy and limitations
- The selected file is read locally in the browser; it is not uploaded.
- No API token, network request, account connection, cookies or tracking are used.
- Maximum file size is 5 MB.
- The tool only analyzes records present in the selected export. It does not fetch live GitHub data, infer missing records, or close issues/PRs.
- Unknown states remain visible as `unknown`; malformed non-object rows are ignored.
- External links are rendered only for valid HTTPS URLs.

## Tests
Run `node --test tests/test_issue_radar.mjs` from the repository root.