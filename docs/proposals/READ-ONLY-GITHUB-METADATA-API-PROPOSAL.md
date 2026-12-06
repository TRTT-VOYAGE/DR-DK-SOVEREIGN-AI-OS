# Read-Only GitHub Metadata API Proposal

**Proposal:** `DRDK-API-001`  
**Status:** Pending Owner review — not enrolled, not enabled, not deployed  
**Baseline:** `DRDK-FPI-002`, pinned to OS-AI commit `3711cc077ecd496effe55dbf19d43f63b82ac2fa` and blob `00cd67a5b2250b0d7fc5f5d49d565aac74c926f0`.

## Objective

Replace the current synthetic-only metadata prototype with a separately approved, narrowly scoped live metadata read pilot. This proposal is deliberately limited to the public Command Center repository. It does not change the existing first-party contract, grant access, or activate a runtime.

## Phase 1 — public pilot only

Verified target:

- Repository: `TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-`
- Repository ID: `1471727658`
- Visibility: public
- Default branch: `main`

The proposed pilot uses unauthenticated public GitHub REST API requests. No PAT, GitHub App, installation token, secret, or credential is needed.

Exact allowlist:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/repos/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-` | Verify repository identity and public metadata |
| GET | `/repos/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-/branches/main` | Read the main branch commit SHA |

Only these response fields may be retained:

- Repository: `id`, `full_name`, `private`, `visibility`, `default_branch`, `archived`.
- Branch: `name`, `commit.sha`.

The client must verify both repository ID and canonical owner/name before accepting a response. It must reject redirects to a different host, unknown paths, extra methods, non-main branches, and unexpected repository identities. Use the GitHub REST API version header and bounded timeouts. Do not persist full response bodies.

## Explicitly out of scope

- Repository contents, source code, assets, Git trees/blobs, issues, pull requests, releases, Actions/workflows, secrets, or user data.
- Any POST, PUT, PATCH, DELETE, dispatch, write, publish, deploy, delete, or force-push operation.
- Any private repository, including OS-AI, SaaS, Godown, Private Vault, and backup repositories.
- Any automatic cross-repository task execution.

## Possible later private-metadata phase

A later phase may be proposed separately. It would require a GitHub App installation explicitly restricted to individually approved repository IDs and only the GitHub App `Metadata: read-only` repository permission. Installation tokens must be minted and held server-side only; never in source, browser code, logs, artifacts, or chat. Private Vault is excluded unless separately authorized in writing after a security review.

## Approval gates

Owner review is required before:
1. Treating this proposal as an approved contract or changing `DRDK-FPI-002`.
2. Running a live API probe as an integration test in CI or a persistent runtime.
3. Adding any repository, endpoint, field, permission, or authentication mode.
4. Creating/installing a GitHub App or enrolling private repositories.
5. Enabling any persistent runtime.

Until then, the current offline adapter remains the only active implementation and all runtime/enrollment flags remain disabled.

## Validation

Run:

```bash
python scripts/validate_read_only_metadata_api_proposal.py
python -m unittest tests.test_read_only_metadata_api_proposal -v
```

These checks validate the proposal and its fail-closed boundaries using local JSON only. They do **not** make a live GitHub API request and do not prove an integration works.

## Evidence boundary

The repository identity was verified through the connected GitHub repository metadata and the current main SHA was re-read. No API credentials were requested or used. No repository setting, installation, secret, production runtime, or existing contract was changed.
