# T-58 — Pull Request Composer

## Purpose

Create a reviewable GitHub pull request from a safe feature branch, with duplicate detection and explicit base-branch support for stacked work.

## Contract

`createGitHubAppWriteClient().createPullRequest({ branch, base = "main", title, body, draft = false })`

- Head must be a safe `feature/*` branch.
- Base must be `main` or a safe `feature/*` branch and must differ from head.
- Title must contain 1–120 printable characters.
- Body must contain 1–20,000 characters and exclude invalid control characters.
- Draft must be boolean.
- Before creation, the client queries all PR states for the exact repository-owned head and requested base.
- An existing open PR is returned with `reused: true`; no duplicate POST occurs.
- An existing closed PR for the same head/base pair blocks creation; reopening is not performed.
- Lookup failure, invalid response or ambiguous match fails closed.
- Only a successful empty lookup permits creation. New PRs set `maintainer_can_modify: false`.

## Stacked PRs

An explicit feature-branch base is supported so sequential trigger work can be reviewed in dependency order. This client does not retarget, merge, close or otherwise mutate existing PRs.

## Authorization and safety

- Uses the repository-scoped GitHub App installation client and its `pull_requests: write` permission check.
- The API can create a PR only; no merge, close, branch deletion, deployment, publication, secret mutation or production-setting change is exposed.
- PR creation remains owner-approval-gated at the trigger registry/orchestrator layer. This client validates its inputs but does not independently authenticate human approval.
- Mocked tests verify the request contract. Live GitHub App PR creation remains NOT TESTED.
