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
