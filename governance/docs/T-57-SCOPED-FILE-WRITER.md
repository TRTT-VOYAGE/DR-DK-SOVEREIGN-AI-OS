# T-57 — Scoped File Writer

## Purpose

Provide a guarded GitHub Contents API write operation for one exact file path on a safe feature branch. T-57 hardens the existing scoped writer with optimistic concurrency: an existing file cannot be replaced unless the caller supplies the exact current Git blob SHA.

## Contract

`createGitHubAppWriteClient().writeScopedFile({ branch, path, content, message, writeScope, expectedSha })`

- `branch` must be a safe `feature/*` ref; `main` is never writable.
- `path` must be a relative repository path, contain no traversal, backslash or control characters, and exactly match an entry in `writeScope`.
- Git metadata, GitHub workflows, Wrangler/runtime configuration, environment files, secret/credential files and common private-key formats are denied.
- Content is UTF-8 text, limited to 1,000,000 encoded bytes.
- Commit messages are required, printable and limited to 160 characters.
- A new file may be created only after the target lookup returns HTTP 404.
- An existing regular file may be updated only when `expectedSha` is a valid 40-character blob SHA and exactly matches the current file SHA returned by GitHub.
- A stale/missing SHA, non-file target, lookup failure or malformed request fails closed before PUT.
- GitHub's Contents API still performs the final concurrency check; a race after lookup is rejected by GitHub because the update SHA is supplied.

## Authorization boundary

`writeScope` is a caller-supplied exact path list. The calling orchestrator MUST derive it from a validated task/owner-approval record; this client does not authenticate a human approval or prove who supplied the scope. A caller must not treat arbitrary user input as an approved scope. No owner-approval bypass or trigger activation is introduced.

## Safety

- Repository scope and short-lived GitHub App installation-token permission checks remain in force.
- No direct write to `main`, force update, branch deletion, PR merge, deployment, publication, secret mutation or production-setting change is provided.
- The trigger remains owner-approval-gated and is not added to `active_trigger_ids`.
- Mocked tests prove request validation and fail-closed behavior only. Real GitHub App authentication and a live service file write remain NOT TESTED.

## Verification

```bash
node --test tests/test_kings_trigger_github_write_client.mjs
node --test tests/test_dk_os_ai_trigger.mjs
```
