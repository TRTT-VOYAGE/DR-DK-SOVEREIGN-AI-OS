# Step 3 — Public Read-only GitHub Metadata Probe

**Status:** Implemented on a feature branch; persistent runtime remains disabled.  
**Approval:** Owner explicitly approved Step 3 on 2026-12-06.  
**Scope:** DRDK-API-001 only; one public Command Center repository; two exact GET routes.

## Execution

`scripts/read_only_github_metadata_probe.py` calls only:

1. `GET https://api.github.com/repos/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-`
2. `GET https://api.github.com/repos/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-/branches/main`

The probe uses Python's standard library, no GitHub token, no Authorization header, no GitHub App, and no credentials. It uses a fixed API host, exact path allowlist, GET-only enforcement, a bounded timeout and response size, and rejects redirects. It checks the repository ID, canonical full name, public visibility, non-private status, default branch and main-branch SHA.

Only the six repository metadata fields and two branch fields from the contract are returned. Additional API response fields are discarded, not persisted.

## Negative tests

Synthetic tests reject:
- POST or any non-GET method before network access;
- unknown paths and contents paths;
- mismatched repository ID or canonical name;
- private repository payloads;
- non-main branch responses;
- Authorization headers;
- redirects to a non-API host.

The tests use synthetic fixtures and do not send write requests. They also verify the live-probe client emits exactly two GET requests and no Authorization header.

## CI controls

The workflow has `permissions: contents: read`, no secrets, and separates deterministic policy/negative tests from the external public API probe.

- Pull-request and main-push events run the policy validator and all synthetic negative tests; the external API probe is skipped.
- Manual `workflow_dispatch` and the daily `schedule` run the same policy/negative tests first, then execute the unauthenticated public probe.
- The probe remains unauthenticated by design. GitHub's shared unauthenticated API quota can return HTTP 403 rate-limit responses; that means the live probe is BLOCKED for that run, not that repository metadata is invalid and not a LIVE PASS.
- No credentials, persistent service, webhook, GitHub App or private repository enrollment is created.

## Evidence labels

- Local unit tests: run in GitHub Actions.
- Live service: PASS only if the unauthenticated public GitHub API calls return matching metadata.
- Rate-limit response: BLOCKED / NOT VERIFIED for that live run.
- Private access, write methods, other endpoints and additional repositories: NOT AUTHORIZED.
- Persistent runtime: NOT ENABLED.
