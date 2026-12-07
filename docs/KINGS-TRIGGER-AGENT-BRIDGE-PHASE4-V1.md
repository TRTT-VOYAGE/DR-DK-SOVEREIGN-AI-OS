# KING's Trigger — Phase 4 Agent Bridge Proof v1

**Repository:** TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS  
**Phase:** 4 — Agent Bridge proof  
**Implementation scope:** authenticated HTTP event ingress, strict task/event policy validation, idempotent adapter handoff contract and automated tests  
**Code status:** authenticated receiver, allowlisted read-only GitHub REST client, GitHub Issue task-store adapter, single-host persistent file event store and composition root are implemented and covered by automated tests. The GitHub App staging workflow successfully minted a short-lived Issues-read-only installation token and completed one authenticated GET for Issue #116 in Run #8. **Runtime status:** no production HTTPS endpoint, host-managed persistent volume, or approved model/agent runtime is configured; automatic ChatGPT wake-up remains NOT VERIFIED.

## What this phase adds

- `agent-bridge/protocol.mjs`: fixed repository allowlist, strict event envelope, HMAC-SHA256 request authentication, five-minute timestamp window, constant-time signature comparison, path-scope checks and protected-action rejection.
- `agent-bridge/server.mjs`: Node HTTP receiver at `POST /v1/events`; body limit 64 KiB; adapter injection for durable task lookup, durable idempotency and approved model/runtime execution.
- `tests/test_kings_trigger_agent_bridge.mjs`: signature, replay-window, tampering, cross-repository, protected-action, unsafe-scope, approval-gate, idempotency and unauthenticated-request tests.

## Event protocol

Headers:
- `X-TRTT-Timestamp`: Unix seconds.
- `X-TRTT-Signature`: `sha256=<hex>`, HMAC-SHA256 over `<timestamp>.<exact raw request body>`.

JSON body (only these keys are accepted):
- `event_type`: `kings.trigger.task.requested`
- `event_id`: stable unique delivery ID.
- `task_id`: stable Phase 1 task ID.
- `repository`: exactly `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`.
- `issue_number`: durable queue issue number.
- `action`: `START`, `CONTINUE` or `VERIFY`.

## Security and governance

- Secret material is injected at runtime; no secret values are committed. The secret must be at least 32 characters.
- Requests outside the five-minute timestamp window, invalid signatures, malformed envelopes and unexpected fields fail closed.
- The task loader must verify issue number, task ID and repository against the durable GitHub issue. The bridge independently checks repository, lifecycle status, action allowlist, risk/approval state, path scope and `feature/*` branch policy.
- Phase 4 excludes merge, delete, force-push, production deployment, live publication, DNS, security/account, billing and external distribution actions.
- `eventStore.claim/complete/fail` must be backed by durable storage in production. The in-memory implementation in tests is test-only and does not provide restart-safe deduplication.
- The runtime adapter must use narrowly scoped credentials, create/use only the task's `feature/*` branch, verify head SHA before writes, run tests, read back changes and create a PR. It must never merge.
- The HTTP receiver does not itself implement a GitHub API client or invoke ChatGPT. Those are injected adapters and are currently NOT CONFIGURED.

## Run tests locally

```sh
node --test tests/test_kings_trigger_agent_bridge.mjs
node --test tests/test_kings_trigger_queue.mjs
node --test tests/test_kings_trigger_ui.mjs
python scripts/validate_kings_trigger_state.py
python -m unittest tests.test_kings_trigger_state -v
```

## Deployment gate — NOT READY

The following code-level components are implemented and tested: HMAC-authenticated HTTP ingress, strict event validation, allowlisted GitHub Issue retrieval, task-policy validation, append-only single-host event journal with atomic locking, and a composition root that requires all adapters to be injected. The staging GitHub App authentication has also been proven by the successful Run #8.

Before a real bridge can be operated:
1. Select and provision an approved HTTPS host with request-size limits, network controls and a persistent single-host volume (or replace the file journal with a transactional shared database before using multiple hosts).
2. Provision a random bridge HMAC secret through that host's secret manager; never put it in GitHub files, workflow inputs or logs.
3. Provision a narrowly scoped GitHub App installation credential for the bridge host. The current Actions probe token is short-lived and scoped Issues: read only; it cannot perform branch writes or create PRs.
4. Implement or approve the actual agent runtime adapter. No ChatGPT wake-up API or runtime endpoint is currently configured, and the staging probe does not invoke a model.
5. Add bounded timeouts, retry policy, rate-limit handling, audit events, health checks and operational monitoring at the host/runtime boundary.
6. Run an end-to-end staging test from a real queued task event through the host, task validation, runtime, feature-branch changes, tests, read-back and PR creation. Keep merge and production release owner-controlled.

**Exit status:** code-level staging components and GitHub App read-only authentication are PASS. Production HTTPS hosting, production secrets, persistent host storage, live bridge-to-runtime handoff, GitHub write adapter, end-to-end PR creation and automatic ChatGPT wake-up remain NOT VERIFIED.


## CI evidence — 2026-12-02

- Governance Contract Validation run [46825950211](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46825950211): **SUCCESS**; Agent Bridge contract test step passed.
- Sovereign Command Router run [46825950182](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46825950182): **SUCCESS**.
- Local Brain Starter CI run [46825950060](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46825950060): **SUCCESS**.
- Unrelated repository inventory run [46825946865](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46825946865): **FAILURE**; not investigated as part of the Agent Bridge scope.

The successful CI validates the reference receiver and tests only. It does not prove a deployed bridge, durable production event storage, live GitHub adapters, model runtime or automatic ChatGPT wake-up.


## Phase 4 integration increment — GitHub Issue task-store adapter

- `agent-bridge/github-issue-task-store.mjs` implements an injected GitHub client adapter. It hard-codes the allowed owner/repository from the protocol contract and never accepts arbitrary repository names or URLs from an event.
- It fetches only the requested issue number and rejects pull requests, closed issues, mismatched issue numbers, unexpected canonical URLs, missing/malformed task markers, unsupported schema versions, repository mismatches and task-ID mismatches.
- The adapter returns the validated durable task record with the verified issue number and canonical issue URL. The existing bridge policy validator then checks lifecycle status, allowed action, risk/approval evidence, path scopes and feature branch policy.
- Tests use a mocked GitHub client; they do not call the live GitHub API or prove production credentials/permissions.
- The runtime wiring remains injected. A production GitHub client, durable event store, model runtime and deployed HTTPS endpoint remain NOT CONFIGURED.


### CI evidence — GitHub Issue task-store adapter
- [Governance Contract Validation 46826553287](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46826553287): **SUCCESS**; Agent Bridge task-store adapter tests passed.
- [Sovereign Command Router 46826553289](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46826553289): **SUCCESS**.
- [Local Brain Starter CI 46826553276](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46826553276): **SUCCESS**.
- Tests use a mocked GitHub client; live API credentials, durable event storage and runtime are not verified.


## Durable event-store adapter v1

- `agent-bridge/file-event-store.mjs` provides `claim`, `complete` and `fail` using an append-only JSON Lines journal.
- Every state transition is appended and fsynced before the operation returns. The journal stores event IDs, state, attempt number, timestamp and bounded failure reason/result details; it must not contain secrets.
- An atomic lock directory serializes writers across processes on one host. It does not automatically steal stale locks: after a crash, an operator must inspect the lock owner and host/process state before removing the lock. This is intentionally fail-closed.
- Re-instantiating the adapter against the same journal preserves duplicate/completed state across process restarts. A previously claimed event returns `in_progress`; it is not automatically re-executed, avoiding duplicate side effects.
- Failed events may be explicitly retried; attempt numbers increase. Completed events remain terminal.
- **Deployment boundary:** this adapter requires a durable persistent filesystem volume and a single-host/single-writer deployment. It is not suitable for ephemeral serverless filesystems, multiple hosts with non-shared locks, or horizontal replicas. For those environments use a transactional shared database adapter with unique event-ID constraints.
- This PR adds the adapter and tests but does not configure or deploy a production volume, event store, bridge endpoint or model runtime. End-to-end automatic ChatGPT wake-up remains NOT VERIFIED.


## CI evidence — Durable Event Store v1
- [Governance Contract Validation 46827094812](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46827094812): **SUCCESS**; Agent Bridge event-store tests passed.
- [Local Brain Starter CI 46827094820](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46827094820): **SUCCESS**.
- [Sovereign Command Router 46827094811](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46827094811): **SUCCESS**.
- Initial run 46826987876 failed due to a FileHandle promise-handling defect; fixed forward in commit `f25d2c6489f8512d8793be6be308f93d2de641f2`. No revert was made.
- The separate repository inventory workflow failed; it is not part of this event-store test suite.


## Agent Bridge composition root — staging integration

- `agent-bridge/create-server.mjs` composes the existing authenticated HTTP receiver with the allowlisted GitHub Issue task-store adapter and append-only file event store.
- Host code must inject: (1) a bridge HMAC secret of at least 32 characters, (2) a persistent journal file path, (3) a GitHub client exposing only the allowlisted issue lookup operation, and (4) an approved runtime adapter.
- The module refuses to start when any dependency is missing. It does not read secrets from files, environment variables, or GitHub Actions and does not create credentials.
- Integration test exercises a signed HTTP event through task lookup, policy validation, durable claim, mock runtime handoff, completion, and duplicate delivery suppression. The test uses a temporary filesystem journal and mocked GitHub/runtime adapters.
- This is a code-level staging composition proof only. The read-only GitHub REST adapter and authenticated Actions probe are implemented; Run #8 proves one real read-only GET. No production secret manager, persistent host volume, model runtime or public HTTPS endpoint is configured. A real runtime must independently enforce scoped feature-branch operations and owner approval gates.


## Read-only GitHub REST task adapter — staging integration

- `agent-bridge/github-rest-client.mjs` implements only `GET /repos/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/issues/{issue_number}`.
- It rejects any owner/repository outside the fixed allowlist, validates the positive issue number, disables redirects, sends the GitHub JSON/API-version headers and obtains a short-lived GitHub App installation token by dependency injection.
- It exposes no write operations and never logs or persists the token. Use the minimum GitHub App permission needed to read repository Issues; do not use a personal access token with broad scopes.
- `createGitHubBackedAgentBridgeServer` composes this REST client with the existing Issue task-store, durable event journal and injected runtime.
- Tests use a mocked fetch transport. They verify the exact URL, GET-only behavior, token header, repository boundary, invalid token/issue rejection and API 404/403 handling.

**Live verification boundary:** GitHub App installation-token minting and one authenticated Issues-read-only API GET were proven by staging workflow Run #8. This does not verify a deployed bridge host, production secret manager, persistent production volume, HTTPS ingress, GitHub write permissions or an agent runtime. The adapter remains a controlled staging component, not a public deployment.


## Authenticated staging read probe

`scripts/probe_github_staging.mjs` provides an explicit, read-only smoke probe for a separately configured staging host or trusted local staging shell. It requires two runtime environment variables:

- `TRTT_GITHUB_APP_INSTALLATION_TOKEN`: short-lived GitHub App installation token with **Issues: read-only** access to this repository.
- `TRTT_GITHUB_STAGING_ISSUE_NUMBER`: an existing open durable task Issue number in this repository.

Run with Node.js 20:

```sh
node scripts/probe_github_staging.mjs
```

The probe performs exactly one GET against the allowlisted Issue endpoint. It never writes to GitHub, prints the token, accepts a repository/URL override, or invokes the model runtime. Its PASS output proves only that the supplied token can read the specified open Issue. Keep the token in the staging host's secret manager; do not add it to GitHub files, workflow logs, screenshots or chat.

Automated tests use a mocked transport. Separately, GitHub Actions Run #8 successfully minted a real short-lived GitHub App installation token and performed one authenticated GET for Issue #116. That proof is limited to read-only GitHub access: no bridge host, HTTPS ingress or runtime handoff was exercised.


### Run the staging probe through GitHub Actions

The manual-only workflow `.github/workflows/kings-trigger-staging-read-probe.yml` runs the same probe on GitHub-hosted Ubuntu with Node.js 20. The owner must add the GitHub App PEM private-key contents as the repository Actions secret `TRTT_GITHUB_APP_PRIVATE_KEY`; never paste the key into chat, an issue, a workflow input or a repository file. The App Client ID is a non-secret identifier configured in the workflow. The pinned `actions/create-github-app-token` v3.4.0 action mints a short-lived installation token scoped to only `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS` with **Issues: read-only** permission, then automatically revokes it when the job completes. No manually generated `TRTT_GITHUB_APP_INSTALLATION_TOKEN` secret or Installation ID input is needed for this workflow. The GitHub App must remain installed on this one repository with Issues read-only access.

After the private-key secret is configured, open Actions → **KING Trigger — Authenticated Staging Read Probe** → Run workflow, and enter the existing open durable task Issue number (for the initial probe, `116`). The workflow performs exactly one GET and has no GitHub write permissions. The private key is never printed or stored in the repository, and the short-lived token is passed only to the probe step. If the private-key secret is absent, the workflow fails before making an API call. The workflow is manual-only; it does not run on push, pull request or merge. A successful run proves one real authenticated read-only API call for that Issue, not that the Agent Bridge model runtime or automatic ChatGPT wake-up is operational.


## Authenticated staging read probe — Run #8 PASS (2026-12-02)

- Workflow: [KING Trigger — Authenticated Staging Read Probe, Run #8](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46877435745).
- Job: `authenticated-read-probe` completed with conclusion `success`; all ten job steps succeeded.
- The workflow validated that `TRTT_GITHUB_APP_PRIVATE_KEY` was configured, minted a short-lived GitHub App installation token scoped to this repository and Issues: read, and completed the read-only GET probe for Issue #116.
- This confirms PEM import, token minting and authenticated read access. It does **not** prove issue write access, GitHub branch/PR write access, a deployed Agent Bridge, a production persistent volume, a model runtime, or automatic ChatGPT wake-up.
- Issue #116's earlier BLOCKED wording about secret setup and dispatch is now stale relative to Run #8; the live bridge/runtime gate remains open and must not be reported as operational.
- No secret values were received, printed, committed or logged. No GitLab backup, Blogger, Telegram, production deployment or Racing work was performed.


## Hosting boundary — TRTT Voyage is Blogger-hosted (2026-12-02)

The owner confirmed that `www.trttvoyage.com` is hosted on Blogger. Treat Blogger as the public website/content and presentation layer only; do not treat the custom domain or Blogger blog as a general-purpose Node.js server, HTTP Agent Bridge host, persistent database, or background runtime. Do not change Blogger theme, posts, publishing state, or DNS as part of this Trigger System work.

Google's Blogger documentation describes custom-domain publishing as pointing the domain to Blogger via DNS/CNAME and configuring the blog's publishing settings; it does not provision a user-managed application server ([custom domain setup](https://support.google.com/blogger/answer/1233387?hl=en), [Blogger publishing settings](https://support.google.com/blogger/answer/9691230?hl=en)).

A possible free-tier backend candidate for evaluation is a separate Cloudflare Worker endpoint with D1 storage, using its own `workers.dev` hostname initially so the Blogger DNS remains untouched. Current official limits show Workers Free includes 100,000 requests/day and 10 ms CPU per invocation; D1 Free includes 5 million rows read/day, 100,000 rows written/day and 5 GB total storage. These are usage limits, not a guarantee of suitability; D1 requests can fail after daily limits are exceeded ([Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [D1 free-limit enforcement](https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/)).

This is only an architecture candidate, not an approved or configured service. The current Node.js bridge needs a Worker-compatible ingress and D1-backed event/task persistence adapter, plus an approved runtime handoff and scoped GitHub write integration. No Cloudflare account/zone access, Worker, D1 database, DNS change, secret, deployment or runtime has been verified. Do not proceed to deployment without owner approval and access confirmation.


## Cloudflare D1 event-store adapter v1 — implementation checkpoint (2026-12-02)

This increment adds `agent-bridge/d1-event-store.mjs`, a Cloudflare D1 binding adapter implementing the existing `claim(eventId, context)`, `complete(eventId, details)`, and `fail(eventId, reason)` contract.

### Behavior and data mapping

- Uses the documented six-table schema from PR #144. The D1 database must have that schema applied before this adapter can run.
- Before claiming an event, the bridge now loads the allowlisted GitHub Issue task record. The D1 adapter upserts the validated task snapshot into `tasks`, inserts the immutable inbound event into `events`, then conditionally inserts an `execution_attempts` row in one D1 `batch()`.
- D1 batch sequencing provides the atomic claim boundary: one concurrent delivery can create a `claimed` attempt; later deliveries see `in_progress` or `completed`; a failed event can be explicitly retried with the next attempt number.
- Event ID reuse with a different task/event payload fails closed. Task ID reuse with a different idempotency key fails closed.
- Completion/failure updates only the current claimed `execution_attempts` row. The `events` table remains append-only under its six-table schema triggers.
- The task snapshot stores the allowlisted repository, issue number, task fields, JSON collections and full validated record JSON. No tokens, HMAC secrets or credential values are accepted as adapter configuration or persisted.
- The adapter requires a Cloudflare D1 binding exposing `prepare()` and `batch()`; it does not provision a database or apply migrations.

### Bridge ordering change

The HTTP receiver now fetches the durable GitHub task before calling `eventStore.claim(eventId, {event, task})`. This is required because the D1 schema has an FK from `events.task_id` to `tasks.task_id`. Duplicate deliveries therefore perform one additional read-only GitHub Issue lookup before D1 idempotency suppression. The GitHub adapter remains Issues-read-only.

### Verification boundary

- New mocked D1 contract tests cover initial claim, duplicate/concurrent delivery, completed-event suppression, retry after failure, event-payload collision, invalid task rejection and missing binding rejection.
- Governance CI runs both the existing Agent Bridge tests and the new D1 adapter tests.
- These tests use a D1-compatible mock; they do not execute SQL against the owner's live Cloudflare D1 database. Live Cloudflare binding integration remains **NOT TESTED**.
- This module is a storage adapter only. The existing HTTP ingress uses Node.js `node:http`; it is not a Cloudflare Worker `fetch(request, env)` handler. A Worker-native ingress/composition adapter, deployed Worker, secret binding, live D1 binding test, approved agent runtime and end-to-end handoff remain **NOT VERIFIED**.
- Do not switch production traffic or populate production task data until the Worker-native adapter and live staging integration are separately implemented, reviewed and tested. No Cloudflare resource, DNS, secret, Worker deployment or production data was changed in this increment.


### CI evidence — D1 event-store adapter v1 (2026-12-02)

- Governance Contract Validation PR run [46889298135](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46889298135): **SUCCESS**; existing Agent Bridge tests and new D1 event-store tests passed.
- Governance Contract Validation push run [46889290986](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46889290986): **SUCCESS**.
- Local Brain Starter CI PR run [46889298090](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46889298090): **SUCCESS**.
- Sovereign Command Router PR run [46889298303](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46889298303): **SUCCESS**.
- Auto-Pilot push run [46889290992](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46889290992): **SUCCESS**.
- Initial D1 retry test run [46889169331](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46889169331) failed on a test assertion expecting failure while the second attempt was still claimed. The test was corrected forward to complete the second attempt before asserting that another failure transition is rejected; latest PR and push Governance runs pass.
- Separate repository inventory run [46889288036](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46889288036) failed outside this adapter's changed-file/test scope; it is not claimed green.

CI uses mocked D1 bindings. It does not prove a live Cloudflare D1 binding, Worker ingress/deployment or production runtime.


## Cloudflare Worker-native ingress and D1 composition v1 — implementation checkpoint (2026-12-02)

This increment adds `agent-bridge/worker.mjs`, a native Cloudflare module Worker entrypoint. It is separate from the existing Node.js `node:http` staging receiver; it does not replace or deploy that receiver.

### Request and authentication contract

- `GET /healthz` returns a liveness-only response with `readiness: not_checked`; it does not claim that D1 or the runtime is healthy.
- `POST /v1/events` accepts only JSON up to 64 KiB and the existing strict event envelope for the single repository `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`.
- The caller supplies a short-lived GitHub App installation token in the standard `Authorization: Bearer` header. The token must be scoped to this one repository with Issues: read. The Worker validates it by fetching the exact allowlisted durable task Issue; it never stores, logs or returns the token.
- This Worker ingress uses GitHub installation-token authentication rather than the Node receiver's HMAC header. Do not mix the two request-signing formats.
- The task Issue remains the authoritative source for task policy. Existing `validateQueuedTask` rejects protected actions, invalid scopes, unsafe branches and missing approval evidence.

### D1 and private runtime composition

- D1 is injected as `env.TRTT_KING_DB`; the Worker composes the existing GitHub Issue task-store and `createD1EventStore` adapters.
- Runtime handoff uses only the private Cloudflare Service Binding `env.KING_RUNTIME`, posting the validated `{event, task}` envelope to `/v1/execute`. The runtime service must durably accept the work and return HTTP 202. No public runtime URL or direct model API is embedded.
- Duplicate/completed events are suppressed; in-progress events return 409; policy failures are recorded as failed attempts; failed runtime handoffs are marked failed so an explicit retry can be considered.
- The Worker itself has no GitHub write adapter and cannot merge, deploy, publish or wake ChatGPT. The downstream runtime must independently enforce scoped feature-branch operations and owner approval.

### Configuration template and verification

- `wrangler.example.toml` documents the D1 binding and private runtime service binding. Its database ID and runtime service name are deliberate placeholders; it is not deploy-ready.
- `tests/test_kings_trigger_worker.mjs` covers liveness semantics, bearer authentication, missing runtime fail-closed behavior, valid handoff, duplicate suppression, policy rejection, runtime failure and payload size.
- Governance Contract Validation runs the Worker tests and syntax check. These tests use injected mocks; they do not prove a live Cloudflare D1 binding, live GitHub token, deployed Worker, configured service binding or production runtime.
- The prior PR #157 status note saying “open” is superseded: GitHub now reports PR #157 merged, merge commit `6688e14019ea2ce47df5677536c89f5f8c616b20`. Its D1 adapter is present on main.
- PR #144 remains open and GitHub currently reports `mergeable=false`; the owner-reported D1 schema itself is already applied and verified in the Cloudflare console. This Worker PR does not merge or rewrite PR #144.
- No Cloudflare resource, secret, D1 production row, DNS, Worker deployment, GitLab, Blogger, Telegram or Racing change was made. Live D1 integration, service binding, runtime execution and automatic ChatGPT wake-up remain NOT VERIFIED.


### Merge verification — Worker-native ingress v1 (2026-12-02)

- PR #158 merged successfully at 2026-12-02T13:23:57Z; merge commit `1e1ac72f35c85748af156a14fa01ea43a448f65a`.
- Main-branch read-back verified `agent-bridge/worker.mjs`, `tests/test_kings_trigger_worker.mjs`, the Wrangler template, Governance workflow wiring, Phase 4 documentation and both canonical memory files.
- Governance Contract Validation run `46890904416` SUCCESS; Worker contract tests reported 8 passed / 0 failed and Worker syntax check passed.
- Local Brain Starter CI run `46890904413` SUCCESS; Sovereign Command Router run `46890905207` SUCCESS. Separate repository inventory run `46890841020` FAILED outside this change scope and is not claimed green.
- This is a code merge only. No Cloudflare Worker deployment, D1 binding, runtime service binding, secret, DNS or production data was configured. Automatic ChatGPT wake-up remains NOT VERIFIED.


## Runtime acceptance versus execution completion — lifecycle correction v2 (2026-12-02)

The Worker ingress lifecycle has been corrected so that HTTP 202 from the private runtime means **accepted/pending**, not completed.

### Updated handoff contract

- Before handoff, the Worker reads the exact active D1 execution attempt and passes `attempt_number` with `{event, task, attempt}` to the private runtime.
- A runtime HTTP 202 response leaves the D1 attempt in `claimed` state and returns `execution_status: pending`. The ingress does not call `complete()` on acceptance.
- After actual execution, the runtime must POST a terminal callback to the Worker:
  - `POST /v1/runtime/events/{event_id}/complete` with JSON `{ "task_id": "...", "attempt_number": 1, "result_status": "finished" }`
  - `POST /v1/runtime/events/{event_id}/fail` with JSON `{ "task_id": "...", "attempt_number": 1, "error_code": "runtime_execution_failed" }`
- Both callbacks require `Authorization: Bearer <64-or-more-hex-character-secret>`. Configure the same randomly generated secret as `KING_RUNTIME_CALLBACK_SECRET` on the ingress Worker and private runtime Worker using each Worker's secret manager. Never commit or paste the value into chat, issues, logs or source files.
- Callback handling checks event ID, task ID, exact attempt number and current attempt state. A callback for an older retry cannot close a newer attempt. Repeated callback for the same already-terminal outcome is acknowledged as `duplicate_ignored`; conflicting terminal outcomes are rejected.
- D1 terminal updates are scoped to the exact event, task and attempt number. Failed attempts can be retried as a new numbered attempt; stale callbacks cannot complete/fail the newer attempt.
- If the runtime accepts a task but never sends a terminal callback, the attempt remains `claimed`; automatic lease expiry/recovery is not implemented in this increment. Add a separately reviewed timeout/reconciliation worker before production use.

### Security and operational boundaries

- Callback authentication uses a high-entropy secret of at least 64 hexadecimal characters and constant-time comparison. The callback endpoint is not a public unauthenticated control surface.
- The private runtime must keep the callback secret only in its secret manager and must send callbacks only after it has a durable execution result.
- The current `wrangler.example.toml` is still a template. It does not configure the callback secret, runtime service, deployment, or public endpoint.
- Tests use mocked D1 and service bindings. No live Cloudflare D1 operation, deployed Worker, secret configuration, private runtime, or callback over a real network has been tested.
- This change does not add GitHub write permissions or a GitHub branch/commit/PR adapter. It does not wake ChatGPT automatically.

### Verification expectations

Governance Contract Validation must pass the Worker contract tests, D1 event-store tests and Worker syntax check. The tests cover 202-pending semantics, authenticated completion/failure callbacks, invalid callback secrets, stale attempt rejection, duplicate callback acknowledgement, exact-attempt D1 updates and retry isolation.


### CI and merge evidence — runtime lifecycle correction v2 (2026-12-02)

- PR #163 merged as commit `3fb3e6e6fcc6324ff98de80affcf9ccce305403a`.
- Governance Contract Validation run [46897810723](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46897810723): **SUCCESS**; all 17 steps passed, including Agent Bridge, D1 event-store and Worker ingress contract tests plus Worker syntax check.
- Local Brain Starter CI run [46897810412](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46897810412): **SUCCESS**.
- Sovereign Command Router run [46897810233](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46897810233): **SUCCESS**.
- Main read-back confirms the HTTP 202 pending lifecycle, authenticated terminal callbacks, exact-attempt D1 transitions and updated tests/docs.
- These are mocked contract tests and code read-back only. No Cloudflare deployment, callback secret, private runtime, live D1/callback test, GitHub write adapter or end-to-end execution is verified.


## Scoped GitHub App write adapter v1 — implementation checkpoint (2026-12-02)

This increment adds `agent-bridge/github-app-write-client.mjs`, a Cloudflare-compatible GitHub App write adapter. It is intentionally not wired into the Worker ingress or deployed runtime until the GitHub App permission change and private runtime are independently verified.

### Permission contract

The adapter requests a short-lived installation token restricted to the single repository `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS` using `repository_names` and exactly these permissions:

- `Contents: write` — create feature refs and create/update files on approved feature branches.
- `Pull requests: write` — open review PRs targeting `main`.
- `Issues: read` — retain read access to durable task records.
- `Metadata: read` — GitHub installation API requirement.

The token response is checked for the exact repository and every requested permission before any write call. Missing permission or repository scope fails closed. The adapter does not expose merge, delete, force-push, Actions workflow mutation, deployment, DNS, publishing or account-management methods.

### Guardrails

- Branch creation is restricted to `feature/*` and starts from `main`.
- File writes require an exact path match in the task's `write_scope`; paths under `.github/`, Wrangler config, environment files, secret directories, and credential/token-named files are denied.
- PR creation targets `main`; it does not merge.
- GitHub App private key supports PKCS#8 and RSA PKCS#1 PEM formats and is read only from runtime configuration. No key material or installation token is stored in source, D1, task issues or logs.
- The adapter requests one-repository installation tokens; the App installation itself must remain selected for only this repository.

### Required runtime secret names (values must never be pasted into chat or committed)

- `GITHUB_APP_ID`
- `GITHUB_APP_INSTALLATION_ID`
- `GITHUB_APP_PRIVATE_KEY`

These are consumed only by the future private runtime Worker secret manager. The GitHub App must first be updated in GitHub App Settings → Permissions to grant the four permission levels above, then the existing installation must be reviewed/authorized for the selected repository. This connector cannot change GitHub App administrative settings or Cloudflare secrets on the owner's behalf.

### Verification boundary

- Mocked contract tests cover JWT/token request, one-repository permission scoping, PKCS#1 and PKCS#8 key parsing, feature-branch creation, exact write-scope enforcement, protected path rejection, PR creation and fail-closed missing permissions.
- Governance CI adds the new test file and syntax-checks the adapter.
- No live installation token with write permissions has been minted, no real GitHub write has been performed using this App, and no Cloudflare runtime secret or deployment has been configured.
- This is a GitHub API adapter only. It does not interpret task briefs, generate code, run tests in a private runtime, or autonomously execute a task. A separate bounded executor/model runtime and timeout/reconciliation remain required.

### Current activation status

The previous GitHub App installation was verified as Issues/Metadata read-only. Until the owner changes the App permission settings and the installation is reauthorized, write-token minting is expected to fail closed. Cloudflare deployment remains blocked because no Cloudflare management/deployment connector or authenticated session is available in this environment; no browser automation or DNS workaround is authorized. No Blogger, GitLab, Telegram or Racing work is included.


### Merge and CI evidence — scoped GitHub App write adapter v1 (2026-12-02)

- PR #165 merged as commit `511dc0d17f707184b8a1438028db6d52d703ce3d`.
- Governance Contract Validation run [46899245780](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46899245780): **SUCCESS**, including the scoped GitHub write-client contract tests and syntax check.
- Local Brain Starter CI run [46899245794](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46899245794): **SUCCESS**.
- Sovereign Command Router run [46899245916](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46899245916): **SUCCESS**.
- Main read-back verified the adapter, tests, workflow, docs and memory markers.
- CI uses mocked GitHub responses. No live App write token, real App-based GitHub write, Cloudflare deployment, private runtime, live D1 test or end-to-end execution is verified.


### Merge read-back — PR #166 (2026-12-02)

- PR #166 merged as `086941653effb3409fc69cb6c7518a0a1d43585f`.
- Main read-back confirms the PR #165 merge/CI record is present in the canonical memory log, HTML marker and this Phase 4 document.
- The scoped GitHub App write adapter is present on main, but no live installation token with write permissions or App-based write was tested.
- Cloudflare private runtime deployment and secret configuration remain blocked by the absence of an authorized Cloudflare management/deployment connector or session in this environment.


## Scoped GitHub App write-capability probe — prepared 2026-12-02

The manual workflow `.github/workflows/kings-trigger-app-write-probe.yml` requests a one-repository installation token with Contents: write, Pull requests: write and Issues: read. It requires the exact dispatch confirmation `RUN_WRITE_PROBE`. The script creates a feature branch from main, writes one non-secret audit artifact under `.kings-trigger-probes/`, and opens a PR to main. It never writes to main or merges.

The workflow has not been dispatched. A successful read-only probe does not establish write permissions. Actual write capability remains NOT VERIFIED until the workflow run succeeds. If token creation fails due to insufficient App permissions, update the App permissions and reauthorize the installation through GitHub settings; do not paste private keys or tokens into chat. The staging probe artifact is retained for audit and must not be deleted without owner approval.


## PR #171 review finding and follow-up correction — 2026-12-02

PR #171 is already merged. Post-merge review found that the run ID guard in `scripts/probe_github_app_write.mjs` used a literal backslash-d regex (`/^\\\\d+$/`) and therefore rejected normal numeric GitHub Actions run IDs. The follow-up correction uses `/^[0-9]+$/`. PR #171's associated CI workflows passed, but the manually dispatched write-probe workflow was not run; live App write capability remains NOT VERIFIED.


### Merge read-back — PR #172 (2026-12-02)

- PR #172 merged as `962a51714618eef8c7a9d4be427d44f70488d033`.
- Governance Contract Validation `46907412628`, Sovereign Command Router `46907412659`, Core-03 Public Metadata Pilot `46907412829`, and Engine Foundation Metadata Pilot `46907412827` completed SUCCESS.
- Main read-back confirms the run ID guard uses `/^[0-9]+$/`.
- The manual App write-probe workflow was not dispatched; live App write capability remains NOT VERIFIED. Current GitHub connector has no workflow-dispatch action.


## Live scoped GitHub App write-probe — verified (2026-12-02)

The manual staging workflow was executed successfully and independently inspected:

- Workflow run [46909405884](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46909405884), job `scoped-write-probe` (ID `143560413865`): **SUCCESS**; all listed steps completed successfully.
- The workflow validated the configured App private key, minted a short-lived installation token scoped to this single repository with Contents and Pull Requests write, created feature branch `feature/kings-trigger-app-write-probe-46909405884` from `main`, wrote one non-secret audit file, and opened [PR #174](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/pull/174).
- PR #174 is intentionally retained OPEN and unmerged as the audit artifact. No main-branch write or merge occurred.
- This is a real staging proof of the selected GitHub App's scoped Contents/Pull Requests write capability. It does not prove that the private runtime is deployed or can execute a task.
- PR #175 recorded the evidence in the canonical memory log and TRTT MAGIC dashboard; it merged as `dd8075e0d1165558aae96a7e28a37ef476d6ddbd`.

### Remaining activation gate

- `wrangler.example.toml` still has the placeholder service name `REPLACE_WITH_APPROVED_PRIVATE_RUNTIME_WORKER` for `KING_RUNTIME`.
- No Cloudflare management/deployment connector or authenticated session is available in this environment. No Worker deployment, Service Binding, `KING_RUNTIME_CALLBACK_SECRET`, GitHub App runtime secrets, or live D1 binding has been configured or verified.
- The private runtime executor and durable terminal callback/reconciliation behavior must be deployed and tested before real task events are accepted.
- Automatic ChatGPT wake-up is not an available/proven capability; a separately approved execution runtime is required.
- No DNS/Blogger changes, GitLab backup, Blogger draft, Telegram publication or TRTT-WORLD-RACING work is included.

**Current status:** GitHub App scoped write capability **PASS**; end-to-end Trigger System **NOT VERIFIED / BLOCKED** on private runtime and Cloudflare activation.


## Private Runtime Worker integration increment — 2026-12-02

- Added `agent-bridge/private-runtime-worker.mjs` as a private service-binding runtime adapter.
- Ingress-to-runtime handoff now requires a shared 64+ hex `KING_RUNTIME_INGRESS_SECRET`; ingress sends it only in the private Service Binding request.
- Runtime validates the event envelope, task policy, repository allowlist and attempt identity before forwarding to `KING_AGENT_EXECUTOR`.
- Runtime reports a terminal result to ingress using the existing authenticated `KING_RUNTIME_CALLBACK_SECRET` callback. For async executor acceptance (202), the executor must call the runtime's authenticated `/v1/executor/events/{event_id}/complete|fail` callback using `KING_AGENT_EXECUTOR_CALLBACK_SECRET`.
- Runtime health reports liveness/configuration only and never exposes secret values.
- Added private runtime Wrangler template and contract tests; governance CI runs both ingress and private runtime tests.
- `KING_AGENT_EXECUTOR` is deliberately not configured yet. The runtime fails closed with 503 until an actual approved agent-executor Worker/service is built and bound. This adapter does not wake ChatGPT or provide a model by itself.
- Required Cloudflare secrets: `KING_RUNTIME_INGRESS_SECRET` on ingress and runtime; `KING_RUNTIME_CALLBACK_SECRET` on ingress and runtime; `KING_AGENT_EXECUTOR_CALLBACK_SECRET` on runtime and the future executor. Use distinct random values, 64+ hex characters; never commit or send them in chat.
- Deployment, live Service Binding, executor availability, D1 integration and end-to-end execution remain NOT VERIFIED. No production deployment was performed.


## Agent Executor Worker v1 — 2026-12-02

- Added `agent-bridge/agent-executor-worker.mjs`, a deterministic, bounded GitHub task executor behind a private Cloudflare Service Binding.
- It validates the event, durable task policy and attempt envelope; authenticates the private runtime using `KING_AGENT_EXECUTOR_INGRESS_SECRET`; and uses the one-repository GitHub App installation to inspect exact read-scope files, create `feature/*` branches, write exact `write_scope` files, and open PRs.
- Write operations require a bounded `execution_plan` embedded in the durable task record: at most 8 files, 16 KiB per file, 48 KiB total, exact write-scope matches, and a PR title/body. No merge, delete, force-push, deploy, publish, DNS or account operations exist in the executor.
- This is a deterministic executor, not an LLM/ChatGPT runtime. ChatGPT wake-up, autonomous code generation, task-plan generation and long-running background reasoning are not implemented. Large plans exceeding the bounded issue-record payload must be handled through a future artifact/D1 plan store.
- Cloudflare deployment configs are added for the executor, private runtime and ingress Workers. A manual GitHub Actions deployment workflow configures ephemeral shared secrets and deploys in dependency order. It requires the owner to run it with exact confirmation `DEPLOY_KING_AGENT_EXECUTOR`; the assistant did not deploy production.
- Required GitHub Actions secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, and `TRTT_GITHUB_APP_PRIVATE_KEY`. The workflow never prints secret values.
- The deployment workflow creates shared 256-bit hex secrets and installs matching copies on the relevant Workers: runtime ingress auth, runtime callback auth and executor ingress auth.
- Automated tests cover task policy, auth, inspect, dry-run, branch creation, scoped writes, PR creation and fail-closed paths. Live Cloudflare deployment, App secret injection, Service Binding, D1 connection and end-to-end execution remain NOT VERIFIED until the manual deployment workflow succeeds.


## Trigger Console — durable execution-plan inputs

- `QUEUE_TASK` now accepts optional `requested_action`, `read_scope_json`, `write_scope_json`, `branch` and `execution_plan_json` inputs.
- `scripts/kings_trigger_queue.mjs` validates and persists only the bounded actions supported by the Agent Executor. Existing queue calls remain backward-compatible and default to `inspect`.
- A write task stores its explicit plan in the durable GitHub Issue JSON snapshot, so the existing Issue task-store can pass it to the private runtime. Plans are limited to 8 files, 16 KiB per file, 48 KiB total, and exact `write_scope` matches.
- This is plan execution, not plan generation. The owner or a separately approved planner must supply the JSON plan; no LLM runtime is configured.
- Queue and executor contract tests pass in Governance Contract Validation run [46920597501](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46920597501).
- Live Cloudflare deployment and real end-to-end event delivery remain NOT VERIFIED.


## Merge and main-branch read-back — PR #182

- PR [#182](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/pull/182) merged on 2026-12-02; merge commit: `02e1ee0a1ac121a5c7d1e3fad799d65f5cb538f6`.
- Governance Contract Validation [46920597501](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46920597501), Local Brain Starter CI [46920597718](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46920597718), Sovereign Command Router [46920597569](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46920597569), Core-03 Metadata Pilot [46920597452](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46920597452), and Engine Foundation Metadata Pilot [46920597594](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46920597594) completed SUCCESS for the merged head.
- Main-branch read-back PASS for Agent Executor Worker, private runtime, GitHub App adapter, queue helper, queue/executor tests, trigger workflow, deployment workflow, all six Wrangler final/bootstrap configs, task schema, Phase 4 docs, append-only memory and TRTT MAGIC HTML.
- Cloudflare deployment and live health checks were not executed. The deployment workflow is available for an owner-triggered run; it expects the Cloudflare API token/account ID and GitHub App private-key repository secrets. No DNS, Blogger, GitLab, Telegram or Racing action was performed.
- Runtime limitation remains: deterministic execution of explicit bounded plans only; no ChatGPT wake-up or model-based plan generation.


## Phase 4 Increment — Trigger Console to Cloudflare Ingress Dispatch (2026-12-02)

- `QUEUE_TASK` now captures the durable task Issue number and stable task ID as workflow outputs.
- The trigger workflow mints a short-lived GitHub App installation token scoped to this one repository with Issues:read, then calls the Cloudflare ingress `POST /v1/events` endpoint.
- Added `scripts/dispatch_kings_trigger_event.mjs`: validates a HTTPS `.workers.dev` origin, stable task identity and issue number; sends the exact allowlisted event envelope; accepts only a confirmed 202 accepted or 200 duplicate response.
- Event ID is deterministic per task (`kings-<task_id>`) to prevent duplicate workflow reruns from re-executing the same task.
- Required repository variable: `KING_TRIGGER_INGRESS_URL`, set to the deployed ingress Worker HTTPS origin (not a secret). Required existing secret: `TRTT_GITHUB_APP_PRIVATE_KEY`.
- The ingress authenticates the short-lived App token by reading the exact durable task Issue before it can claim a D1 event and hand off to private runtime → Agent Executor.
- This completes the code path from GitHub QUEUE_TASK workflow to Cloudflare ingress. Live delivery remains NOT VERIFIED until Workers are deployed and `KING_TRIGGER_INGRESS_URL` is configured.


## Readiness diagnostics — /readyz

The public ingress exposes `GET /readyz` as a read-only readiness diagnostic. It checks that the configured D1 database contains the six required application tables (`tasks`, `events`, `execution_attempts`, `checkpoints`, `owner_approvals`, `audit_log`) and calls the private runtime health endpoint through the existing Service Binding. The private runtime in turn probes the agent executor through its private Service Binding. The response exposes only component states; it never returns credentials, secret values, raw exceptions, or internal binding names. HTTP 200 means these configuration/connectivity checks passed; HTTP 503 means at least one component is not ready. This is a read-only check: it does not create a task, mutate D1, or prove that a GitHub event can complete end-to-end. A controlled staging event remains a separate verification step.



## Cloudflare account availability checkpoint — 2026-12-02

The owner confirmed that a Cloudflare account exists. This is an owner-reported fact; no Cloudflare connector/API access is available in this workspace, and no account, zone, Workers project, D1 database, billing state, free-tier eligibility, or permissions have been independently inspected. Treat Workers + D1 as a candidate only. Next safe step is owner-led read-only inspection of the Cloudflare dashboard and confirmation that Workers and D1 are available on the intended account. Do not request API tokens or secret values in chat. Do not create resources, change DNS, add secrets, or deploy without explicit approval. Blogger remains unchanged and is not the backend runtime.


## Wrangler D1 provisioning command checkpoint — 2026-12-02

The owner supplied `wrangler d1 create my-db-name` as the proposed D1 provisioning command. This is a real Cloudflare resource-creation operation when run in an authenticated Wrangler environment; it was **not executed** in this workspace. No Cloudflare CLI/session or Cloudflare account connector is available here, and no D1 database existence has been verified. Suggested resource name `trtt-king-memory` is only a naming suggestion, not a created resource. Before running, confirm the intended Cloudflare account and explicitly authorize creation; after execution, capture only the non-secret database name, database ID and binding details. Never share API tokens or credentials in chat. No Worker, D1 database, DNS, secret, deployment or Blogger change was made.


## Wrangler D1 provisioning command checkpoint — 2026-12-02

The owner supplied `wrangler d1 create my-db-name` as the proposed D1 provisioning command. This is a real Cloudflare resource-creation operation when run in an authenticated Wrangler environment; it was **not executed** in this workspace. No Cloudflare CLI/session or Cloudflare account connector is available here, and no D1 database existence has been verified. Suggested resource name `trtt-king-memory` is only a naming suggestion, not a created resource. Before running, confirm the intended Cloudflare account and explicitly authorize creation; after execution, capture only the non-secret database name, database ID and binding details. Never share API tokens or credentials in chat. No Worker, D1 database, DNS, secret, deployment or Blogger change was made.


## Cloudflare D1 — owner-reported database creation and initial schema (2026-12-02)

The owner reports that D1 database `trtt-king-db` was created successfully; dashboard showed storage 12.29 kB and Number of Tables 0. This is owner-reported and not independently read through Cloudflare API. The following initial schema is proposed for the existing GitHub Agent Bridge task/event model. It has **not** been executed against D1; table creation and SQL validation remain NOT TESTED until owner applies it and reads back the table list.

Design: six tables — `tasks` (canonical task snapshot and unique task idempotency key), `events` (immutable inbound event records, event_id primary key), `execution_attempts` (retry/claim lifecycle), `checkpoints` (append-only verification evidence), `owner_approvals` (separate approval state/evidence), and `audit_log` (append-only audit trail). JSON arrays/objects mirror the existing task-state schema. Events, checkpoints and audit_log have update/delete rejection triggers. Foreign keys and indexes are included. Cloudflare D1 enforces foreign keys by default; the SQL intentionally does not try to toggle `PRAGMA foreign_keys` inside a D1 query.

Security boundary: do not store HMAC secrets, GitHub tokens, private keys, OAuth credentials or any secret values in D1. Keep secrets in the runtime's secret manager. The database is not a substitute for the existing GitHub issue task source of truth until a D1 adapter is implemented, tested and approved.

### Proposed SQL (not yet applied)

```sql
-- TRTT KING Trigger — initial Cloudflare D1 schema
-- Apply once to database: trtt-king-db
-- No credentials, API tokens, HMAC keys or private keys belong in this database.

CREATE TABLE IF NOT EXISTS tasks (
  task_id TEXT PRIMARY KEY,
  issue_number INTEGER UNIQUE,
  repository TEXT NOT NULL CHECK (repository = 'TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS'),
  title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 160),
  owner_brief TEXT NOT NULL CHECK (length(owner_brief) BETWEEN 1 AND 4000),
  macro_stage INTEGER NOT NULL CHECK (macro_stage BETWEEN 1 AND 6),
  trigger_id INTEGER NOT NULL CHECK (trigger_id BETWEEN 1 AND 100),
  status TEXT NOT NULL CHECK (status IN ('proposed','queued','in_progress','checkpoint_pending','waiting_for_owner','blocked','pr_open','completed','cancelled')),
  risk_tier TEXT NOT NULL CHECK (risk_tier IN ('low','moderate','high')),
  requested_action TEXT NOT NULL CHECK (requested_action IN ('inspect','dry_run','write_scoped_files','create_branch','create_pull_request','merge','delete','force_push','production_deploy','live_publish','dns_change','security_account_change','account_access_change','billing_payment','external_distribution')),
  read_scope_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(read_scope_json)),
  write_scope_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(write_scope_json)),
  branch TEXT,
  head_sha TEXT,
  pull_request_url TEXT,
  approval_required INTEGER NOT NULL DEFAULT 0 CHECK (approval_required IN (0,1)),
  approval_status TEXT NOT NULL CHECK (approval_status IN ('not_required','pending','approved','rejected','expired','revoked')),
  completed_steps_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(completed_steps_json)),
  acceptance_checks_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(acceptance_checks_json)),
  next_step TEXT,
  stop_condition TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  record_json TEXT NOT NULL CHECK (json_valid(record_json)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_verified_at TEXT,
  CHECK (branch IS NULL OR branch LIKE 'feature/%'),
  CHECK (head_sha IS NULL OR (length(head_sha) = 40 AND head_sha NOT GLOB '*[^0-9a-f]*')),
  CHECK (approval_required = 1 OR approval_status = 'not_required'),
  CHECK (risk_tier <> 'high' OR approval_required = 1)
);

CREATE TABLE IF NOT EXISTS events (
  event_id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES tasks(task_id),
  event_type TEXT NOT NULL CHECK (event_type = 'kings.trigger.task.requested'),
  action TEXT NOT NULL CHECK (action IN ('START','CONTINUE','VERIFY')),
  payload_json TEXT NOT NULL CHECK (json_valid(payload_json)),
  received_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS execution_attempts (
  attempt_id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL REFERENCES events(event_id),
  task_id TEXT NOT NULL REFERENCES tasks(task_id),
  attempt_number INTEGER NOT NULL CHECK (attempt_number >= 1),
  status TEXT NOT NULL CHECK (status IN ('claimed','completed','failed')),
  started_at TEXT NOT NULL,
  finished_at TEXT,
  error_code TEXT,
  output_summary TEXT,
  UNIQUE (event_id, attempt_number)
);

CREATE TABLE IF NOT EXISTS checkpoints (
  checkpoint_id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES tasks(task_id),
  attempt_id INTEGER REFERENCES execution_attempts(attempt_id),
  checkpoint_type TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('passed','failed','not_tested','not_verified','blocked')),
  summary TEXT NOT NULL,
  evidence_url TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS owner_approvals (
  approval_id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES tasks(task_id),
  requested_action TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','approved','rejected','expired','revoked')),
  requested_at TEXT NOT NULL,
  decided_at TEXT,
  decided_by TEXT,
  evidence_url TEXT,
  decision_note TEXT
);

CREATE TABLE IF NOT EXISTS audit_log (
  audit_id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('owner','agent','system')),
  actor_id TEXT,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(details_json)),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tasks_status_updated ON tasks(status, updated_at);
CREATE INDEX IF NOT EXISTS idx_events_task_received ON events(task_id, received_at);
CREATE INDEX IF NOT EXISTS idx_attempts_task_started ON execution_attempts(task_id, started_at);
CREATE INDEX IF NOT EXISTS idx_checkpoints_task_created ON checkpoints(task_id, created_at);
CREATE INDEX IF NOT EXISTS idx_approvals_task_status ON owner_approvals(task_id, status);
CREATE INDEX IF NOT EXISTS idx_audit_resource_created ON audit_log(resource_type, resource_id, created_at);

-- Append-only history tables: changes are recorded as new rows, never overwritten.
CREATE TRIGGER IF NOT EXISTS events_no_update
BEFORE UPDATE ON events BEGIN SELECT RAISE(ABORT, 'events are append-only'); END;
CREATE TRIGGER IF NOT EXISTS events_no_delete
BEFORE DELETE ON events BEGIN SELECT RAISE(ABORT, 'events are append-only'); END;
CREATE TRIGGER IF NOT EXISTS checkpoints_no_update
BEFORE UPDATE ON checkpoints BEGIN SELECT RAISE(ABORT, 'checkpoints are append-only'); END;
CREATE TRIGGER IF NOT EXISTS checkpoints_no_delete
BEFORE DELETE ON checkpoints BEGIN SELECT RAISE(ABORT, 'checkpoints are append-only'); END;
CREATE TRIGGER IF NOT EXISTS audit_log_no_update
BEFORE UPDATE ON audit_log BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;
CREATE TRIGGER IF NOT EXISTS audit_log_no_delete
BEFORE DELETE ON audit_log BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;

```

### Apply and verify

1. Select the existing `trtt-king-db` database in Cloudflare Dashboard > Workers & Pages > D1 > Console.
2. Paste and execute the SQL above once. It uses `IF NOT EXISTS` for tables, indexes and triggers, so it can be re-run safely if a partial apply occurred; still inspect errors.
3. Verify with `SELECT name, type FROM sqlite_master WHERE type IN ('table','index','trigger') ORDER BY type, name;` and `PRAGMA foreign_key_check;`.
4. Expected six application tables: `tasks`, `events`, `execution_attempts`, `checkpoints`, `owner_approvals`, `audit_log`; SQLite may also show `sqlite_sequence` because attempts/audit use AUTOINCREMENT.
5. Do not populate production task data until the Worker/D1 adapter and migration tests are ready.

**Status:** database creation — PASS (owner-reported); schema design — prepared; schema execution/read-back — NOT TESTED; production Agent Bridge runtime — NOT VERIFIED.


## D1 schema execution and owner-console verification — PASS (2026-12-02)

The owner applied the documented SQL to Cloudflare D1 database `trtt-king-db` and supplied console read-back. The inventory query returned all six application tables (`tasks`, `events`, `execution_attempts`, `checkpoints`, `owner_approvals`, `audit_log`), all six planned performance indexes, and all six append-only triggers:

- `events_no_update`, `events_no_delete`
- `checkpoints_no_update`, `checkpoints_no_delete`
- `audit_log_no_update`, `audit_log_no_delete`

The output also included expected SQLite/Cloudflare system objects: constraint autoindexes, `sqlite_sequence`, and `_cf_KV`. The owner reports `PRAGMA foreign_key_check;` executed successfully with no violation rows. Therefore D1 schema object creation and current foreign-key integrity are **PASS based on owner-provided Cloudflare Console output**; the agent has not accessed the Cloudflare API directly.

This verification does not establish a Worker/D1 adapter, migrations tested against Cloudflare, production HTTPS hosting, production secrets, a live Agent Bridge runtime, task execution, GitHub write access, or automatic ChatGPT wake-up. The append-only triggers block ordinary SQL UPDATE/DELETE operations on the three history tables, but are not tamper-proof against a database administrator altering the schema or dropping triggers. Do not populate production task data until the D1 adapter and migration/integration tests are ready.


## Issue #210 live smoke-test reconciliation — 2026-12-03

- The owner-only /king-trigger START comment was accepted and workflow run 46954907235 completed SUCCESS; the recorded outcome is dispatch accepted to the Cloudflare Agent Bridge.
- The ingress worker contains an authenticated terminal callback route at /v1/runtime/events/{event_id}/complete|fail; the private runtime contains the callback handoff. Automated tests cover callback authentication, active-attempt matching, duplicate handling, and readiness checks.
- A successful dispatch is not a terminal callback. Live /readyz success, D1 persistence for task TRTT-20261202-KING-SMOKE01, the runtime's actual README read, and a terminal completion callback remain NOT VERIFIED from the issue history.
- Keep issue #210 open until a live staging run records the terminal result. No production deployment or secret access is authorized by this record.


## 2026-12-07 — /readyz 404 root-cause analysis

**Finding: stale deployed ingress code is the strongest evidence-backed explanation for the previously observed HTTP 404. The active Cloudflare version is not independently read back in this session, so this remains a high-confidence diagnosis rather than a live deployment verification.**

- Current repository main contains GET /readyz in agent-bridge/worker.mjs (current file blob: f257ae161fca649bf57ef9bea8dc1bd25abd1f14). The ingress Wrangler config points its main entry to that exact file and binds D1 as TRTT_KING_DB plus the private runtime as KING_RUNTIME.
- The route was introduced by PR #202, merge commit 74e9e7c7efa405e02c745f2ec19e6684f1fa6f14, timestamped 2026-12-02 19:10:48 UTC.
- The latest specifically recorded successful Cloudflare stack deployment is Run #18 (https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/46945151831), started 2026-12-02 18:54:33 UTC from commit e559ecfaa14ecfed0c3c6cf8ad06c26b8d124397. It recorded ingress version fc67e35b-ca5a-4934-9ee9-01df4d128f2f and hostname https://trtt-king-trigger-bridge.engrtaher2017.workers.dev. That deployment started before PR #202 added /readyz.
- In the current source handler, absent/unavailable D1 or private-runtime bindings result in HTTP 503 and a sanitized readiness=not_ready body. They do not explain an HTTP 404 from the current handler.
- Therefore, if the historical live observation (/healthz = 200, /readyz = 404) is reproduced, it indicates the request is not reaching the current route implementation—most plausibly an older deployed Worker version or a hostname/script/routing mismatch.
- A GET-only live probe was attempted from this session, but DNS resolution for the workers.dev hostname failed in the execution environment. Current Cloudflare active version and current endpoint status are therefore NOT VERIFIED. No production deployment, secret access, D1 mutation or Cloudflare setting change was performed.
- The live probe now emits a structured readyz_route_not_found diagnostic with the source-contract distinction (binding failure = 503, route mismatch = 404). Unit coverage asserts this classification.
- Owner-controlled next step: run the manual DR-DK Live Ingress Smoke Test workflow. If it confirms /healthz = 200 and /readyz = 404, review the active Worker/version and then separately authorize a deployment of the reviewed ingress config. Do not treat this PR or CI as a deployment.
