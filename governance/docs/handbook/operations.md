# Operating guide

## Standard change procedure

1. Confirm this repository is the correct target; use the full owner/name and ID 1475803227.
2. Inspect existing files, open PRs, branch state and relevant workflows.
3. Create a narrowly scoped feature branch from the current default branch.
4. Make the smallest complete change and preserve existing content and history.
5. Run relevant project tests and mkdocs build --strict for documentation changes.
6. Inspect the complete diff and fetch changed files back from GitHub.
7. Open a PR with exact scope, test evidence and known limitations.
8. Integrate only after required checks and approvals are satisfied.
9. Record the resulting commit, PR and test outcome in the authorized audit/memory log.

## Repository-specific operating boundary

One task is routed to one authorized repository unless a scoped cross-repository manifest explicitly names each target. No fuzzy repository aliases, silent write fan-out, direct main writes, secret handling in chat or unverified runtime claims.

## Evidence required for an operational claim

A workflow file, README statement, menu card or design document alone is insufficient. Record the actual service, workflow run, commit SHA, status and observed output. Mark unavailable tests as NOT TESTED rather than assuming success.
