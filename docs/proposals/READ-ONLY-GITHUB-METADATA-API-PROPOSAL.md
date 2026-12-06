# Read-Only GitHub Metadata API Proposal

**Proposal:** `DRDK-API-001`  
**Status:** Pending Owner review — not enrolled, not enabled, not deployed  
**Baseline:** `DRDK-FPI-002`, pinned to OS-AI commit `3711cc077ecd496effe55dbf19d43f63b82ac2fa` and blob `00cd67a5b2250b0d7fc5f5d49d565aac74c926f0`.

## Objective

Define a narrowly scoped public GitHub metadata-read pilot. This proposal is limited to one verified public repository. It does not change the existing first-party contract, grant private access, or activate a runtime.

## Step 1 — approved endpoint allowlist (public pilot only)

Verified target:

- Repository: `TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-`
- Repository ID: `1471727658`
- Visibility: public
- Default branch: `main`

The Phase 1 pilot uses unauthenticated public GitHub REST API requests. No PAT, GitHub App, installation token, secret, or credential is needed.

| Method | Exact endpoint | Allowed purpose |
|---|---|---|
| GET | `/repos/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-` | Verify repository identity and allowlisted repository metadata |
| GET | `/repos/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-/branches/main` | Read only the public main-branch name and commit SHA |

Only these response fields may be retained:

- Repository: `id`, `full_name`, `private`, `visibility`, `default_branch`, `archived`.
- Branch: `name`, `commit.sha`.

The client must verify both repository ID and canonical owner/name before accepting a response. It must reject redirects to a different host, unknown paths, extra methods, non-main branches, and unexpected repository identities. Use the GitHub REST API version header and bounded timeouts. Do not persist full response bodies.

**Important permission distinction:** GitHub documents the repository endpoint as requiring `Metadata: read` for private resources, while the branch endpoint requires `Contents: read` for private resources. Both endpoints can be called without authentication for public resources. Therefore this proposal uses the branch endpoint only against the verified public repository without authentication. It does not grant or request `Contents: read`.

## Step 2 — minimum permission contract

### Phase 1: public pilot

- Authentication: none.
- GitHub App: none.
- PAT/token: none.
- Permission grant: none.
- Repository allowlist: exactly the public Command Center repository ID `1471727658`.
- Methods: `GET` only.
- Endpoints: exactly the two routes in Step 1.
- Runtime: disabled pending Owner approval and a separately authorized Step 3.
- Enrollment: `not_enrolled`.

### Any future private metadata phase

This is **not authorized by this proposal**. If separately proposed and approved:

- GitHub App installation must be restricted to individually approved repository IDs.
- Minimum permission for the repository-metadata endpoint only: GitHub App repository permission `Metadata: read`.
- The branch endpoint is excluded because GitHub requires `Contents: read` for that endpoint on private repositories; this proposal does not request or grant it.
- Installation tokens, if ever approved, must remain server-side only and must never appear in source, browser code, logs, artifacts, or chat.
- Private Vault remains excluded unless separately authorized in writing after security review.

## Explicitly denied

- Any private repository access under this proposal.
- Repository contents, source code, assets, Git trees/blobs, issues, pull requests, releases, Actions/workflows, secrets, or user data.
- Any `POST`, `PUT`, `PATCH`, `DELETE`, dispatch, write, publish, deploy, deletion, or force-push operation.
- Any automatic cross-repository task execution.
- Any endpoint, repository, branch, response field, permission, or authentication mode not explicitly allowlisted.

## Approval gates

Owner review is required before:
1. Treating this proposal as an approved contract or changing `DRDK-FPI-002`.
2. Running a live API probe as an integration test in CI or a persistent runtime.
3. Adding any repository, endpoint, field, permission, or authentication mode.
4. Creating/installing a GitHub App or enrolling private repositories.
5. Enabling any persistent runtime.

Until then, the current offline adapter remains the only active implementation and all runtime/enrollment flags remain disabled.

## Negative-test requirements for the next step

Before any live probe, tests must demonstrate rejection of non-GET methods, unknown paths, non-allowlisted repositories, mismatched repository IDs/canonical names, non-main branches, private-repository targets, redirects to non-GitHub hosts, unexpected response fields, and any request containing an authorization credential in this public-only phase. Tests must use synthetic fixtures and must not send a write request.

## Validation

Run:

```bash
python scripts/validate_read_only_metadata_api_proposal.py
python -m unittest tests.test_read_only_metadata_api_proposal -v
```

These checks validate the proposal and fail-closed boundaries using local JSON only. They do **not** make a live GitHub API request and do not prove an integration works.

## Evidence boundary

The repository identity was verified through the connected GitHub repository metadata. No API credentials were requested or used. No repository setting, installation, secret, production runtime, or existing contract was changed.

## Step 3 — approved public-only live probe

Owner approval for Step 3 is recorded in the PR discussion and append-only OS memory. The implementation and evidence plan are documented in [STEP-3-PUBLIC-METADATA-PROBE.md](STEP-3-PUBLIC-METADATA-PROBE.md). The probe remains limited to the exact public GET routes above; no token, private access, or persistent runtime is enabled.
