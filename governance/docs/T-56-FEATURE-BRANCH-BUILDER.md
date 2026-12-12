# T-56 — Feature Branch Builder

## Purpose

Create a predictable, collision-checked Git feature branch from the repository's current `main` ref using the existing least-privilege GitHub App write client.

## Branch naming contract

`buildFeatureBranchName({ triggerId, summary, date })` returns:

`feature/tNNN-<safe-summary-slug>-YYYYMMDD`

- Trigger ID must be an integer from 1 through 100.
- Summary must contain 3–120 characters.
- Date must be a real calendar date in ISO `YYYY-MM-DD` form.
- The summary is normalized to a lowercase ASCII slug; a non-ASCII-only summary uses the safe fallback `task`.
- The same inputs always produce the same branch name.

## Creation contract

Use `createFeatureBranchFromRequest({ triggerId, summary, date })` on the existing GitHub App write client.

1. Build and validate the deterministic branch name.
2. Check whether the exact branch already exists. An existing branch is never overwritten.
3. If the existence check fails for anything other than HTTP 404, stop without creating a branch.
4. Resolve the current `main` SHA and create the new ref from that exact SHA.
5. Return the branch name, base ref, base SHA, and created commit SHA.

The existing `createFeatureBranch({ branch, base })` API remains available for compatibility.

## Safety boundary

- Branch creation is restricted to the configured repository and `main` base.
- Uses the existing short-lived, repository-scoped GitHub App installation token and its explicit permission checks.
- No force update, branch overwrite, branch deletion, direct file writes, PR creation, merge, deployment, publication, secret mutation, or production setting change is performed by this feature.
- No private Godown contents, browser-local records, or prior conversation data are fetched or inferred. The caller supplies only the branch summary and date.
- A successful mocked test does not prove a live GitHub App installation or production permission configuration.

## Verification

```bash
node --test tests/test_kings_trigger_github_write_client.mjs
```

The tests use an injected fake fetch implementation. Live GitHub App authentication and branch creation remain NOT TESTED until exercised in an explicitly authorized real-service environment.
