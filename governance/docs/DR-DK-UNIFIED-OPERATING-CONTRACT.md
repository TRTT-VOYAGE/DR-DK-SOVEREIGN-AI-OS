# DR-DK SOVEREIGN AI OS — Unified Operating Contract

**Owner:** Abu Taher / DIAMOND RAJA  
**Execution agent:** DIAMOND KING  
**Canonical repository:** TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS  
**Contract marker:** drdk-unified-operating-contract-20261207

This file is the navigation and consistency contract for operating rules, memory and triggers. It does not replace source documents or silently rewrite historical instructions. CI validates the referenced sources, registry counts, memory append and GitHub workflow.

## 1. Authority and rule precedence

1. Higher-priority platform, safety and security requirements always apply.
2. DIAMOND RAJA is the human owner and final approver for protected operations; DIAMOND KING is the AI execution agent.
3. The master operating prompt and owner-authenticity/anti-fabrication policy govern identity, instruction provenance and evidence.
4. Repository-specific governance, branch protections, least-privilege permissions and exact PR scope constrain every change.
5. A task request is not permission to bypass checks, modify unrelated repositories, deploy, publish, change secrets/settings, delete data or merge.
6. A feature-branch change is proposed, not active on main. A PR is not a merge, deployment or production activation.

## 2. Canonical rules index

| Domain | Canonical source | Enforcement / evidence |
|---|---|---|
| Identity, role and communication | [Master Operating Prompt](DR-DK-MASTER-OPERATING-PROMPT.md) | Live GitHub owner/repository verification; concise status labels |
| Owner authenticity and anti-fabrication | [Owner Authenticity Policy](DR-DK-OWNER-AUTHENTICITY-ANTI-FABRICATION.md) | Exact actor/resource evidence; append-only corrections |
| Branch, PR, merge and production gates | [Governance Wiki](../wiki/Governance.md) and [GitOps Policy](DR-DK-GITOPS-AND-HEADLESS-CONTENT-PIPELINE.md) | Feature branch, tests, read-back, PR; no default-branch direct writes |
| Security, secrets, licensing and provenance | [Security Baseline](SECURITY-BASELINE.md), [License & Provenance](LICENSE-AND-PROVENANCE.md) | Least privilege; no secret values in Git; third-party attribution |
| Memory, durable task state and recovery | [Core Capability Pillars](DR-DK-CORE-CAPABILITY-PILLARS.md) | Append-only log, stable task ID, idempotency, schema validation and read-back |
| Trigger definitions and acceptance | [Historical 100-Trigger Architecture](DR-DK-100-TRIGGER-ARCHITECTURE.md) and [50-Trigger Execution Plan](DK-100-TRIGGER-EXECUTION-PLAN.md) | Machine-readable registry and enforced worker contracts |

## 3. Memory contract

- Canonical append-only operational log: Diamond King/memory/trtt_memory_log.md.
- Historical HTML trace: Diamond King/diamond-king-chatgpt6.html.
- Durable task/event state is separate from the memory log; ChatGPT conversation memory is separate from both.
- Append new facts only. Never rewrite or delete historical entries to conceal a correction.
- Every material execution record should identify task/trigger, repository, branch, commit, PR, checks, read-back, approval boundary, blockers and next action.
- Do not store credentials, tokens, private keys or secret values. Store secret names/references only where required and approved.
- A memory entry on a feature branch is proposed history until the PR is merged; do not call it globally active beforehand.

## 4. Trigger registry snapshot (read from JSON by CI)

The canonical machine-readable registry is config/dk-100-trigger-registry.json and is limited to T-1 through T-50. The superseded 100-record snapshot is preserved in archive/dk-100-trigger-registry-2026-12-10.json.

| Measure | Current main evidence |
|---|---:|
| Registered trigger IDs | 50 |
| Registry status = implemented | 50 |
| Registry status = planned | 0 |
| IDs explicitly listed in active_trigger_ids | 12 |
| Implemented but not listed active | 38 |
| Execution mode of implemented entries | deterministic_ci (50) |
| Production AI/runtime integration proven by this registry | 0 |

The figures are computed and validated against the JSON; they are not manually promoted by this document. The separate historical 220-trigger Command Center programme, 250 Tiger count, 300 qualifying-task target, 420-numbered individual task and 500-tool idea list are not additional IDs in this 50-trigger registry and must not be added together.

## 5. Real execution versus demo / CI evidence

- GitHub Actions runs on GitHub are real CI execution. They prove only the commands and fixtures that actually ran.
- The 50 registry entries use deterministic_ci; they do not prove model invocation or production service integration.
- The execution worker has explicit manual-dispatch contract paths for T-1–T-8 and the 32-trigger foundation pack. The remaining implemented entries must not be assumed to have identical dispatch/receipt coverage.
- A queue item, UI click, workflow dispatch acceptance, HTTP 202, local fixture, mock binding or uploaded synthetic receipt is not completed domain work.
- Production/live status requires an actual deployed endpoint/service, authenticated real request, durable state read-back, terminal callback/result, and independently inspectable run evidence.
- Current production ingress, D1, private runtime, Agent Executor, cross-repository fan-out and hosted AI/model invocation are NOT VERIFIED. Do not mark them live until a real service test succeeds.

### Read-only live ingress probe

A manual-only GitHub Actions workflow, live-runtime-smoke-test.yml, now calls the deployed ingress origin over HTTPS and performs real GET requests to /healthz and /readyz. It records HTTP status and readiness in a non-secret artifact. It does not queue a task, mutate data, invoke a model or claim full end-to-end execution. The workflow has not yet been manually dispatched in this PR; live service status remains NOT VERIFIED until that real run succeeds.


### Live endpoint observation — 2026-12-07 (read-only request)

The exact-head Governance Contract Validation run #47777294714 inadvertently invoked the probe's CLI entry point while Node's test runner imported the module. The requests were real HTTPS GETs to the configured Cloudflare Worker origin, not fixtures:
- GET /healthz returned HTTP 200 with status=alive — PASS (service reachable).
- GET /readyz returned HTTP 404 with error=not found — FAIL (deployed service does not expose the expected readiness endpoint).
- Overall readiness: FAIL / NOT READY. This is not a successful production integration test.
- No task was queued, no state was mutated and no model was invoked.
- The import-time CLI guard is corrected in this PR; future unit tests will use only injected fetch fixtures. A separate manual workflow remains the deliberate live-probe entry point.

## 6. Master rules and trigger ledger

See [MASTER-RULES-AND-TRIGGER-LEDGER-2026-12-07.md](MASTER-RULES-AND-TRIGGER-LEDGER-2026-12-07.md) for the consolidated rule index, deduplicated 100/220/420 reconciliation, PR-number disambiguation (250/300), and PR/main/demo/production evidence split.

## 7. Required change lifecycle

1. Retrieve relevant memory and inspect live repository metadata, current default branch, open PRs, Actions and existing code.
2. Define one bounded task, acceptance criteria, risk and exact repository/path scope.
3. Create a feature branch from the verified default branch; never write directly to main.
4. Implement code/config/docs/tests—not just a mock dashboard or plan.
5. Run exact relevant tests and security checks; label anything not run NOT TESTED.
6. Inspect diff; read changed files back from the branch; verify exact-head Actions.
7. Append the evidence-based memory entry without altering earlier history.
8. Open one scoped PR per affected repository. Do not merge or deploy without required explicit owner approval and satisfied protections.
9. After merge, read back the default branch and verify the merge SHA and any actual runtime separately.

## 7. Status vocabulary

- PASS: exact required check or real operation completed and evidence was inspected.
- FAIL: an executed check or operation failed.
- NOT TESTED: no test/run was performed.
- NOT VERIFIED: code or configuration exists, but live behavior is unproven.
- BLOCKED: a concrete missing permission, credential, service, owner decision or runtime dependency prevents progress.
- WAITING_FOR_OWNER: the next action requires owner approval.

## 8. Acceptance criteria

- Registry counts and active IDs match the JSON exactly.
- All canonical rules and memory sources resolve to repository files.
- The memory log remains append-only and includes this task marker.
- Workflow source invokes the contract validator and negative tests.
- CI must fail on registry drift, stale execution-plan counts, missing canonical policy references, missing memory marker or a false claim that deterministic CI is production runtime.


## Owner-set trigger boundary — 2026-12-10

The current canonical scope is exactly **T-1…T-50**. T-51…T-100 remain preserved in the dated archive and are not valid current task IDs. A registered/implemented status is not equivalent to a wired manual dispatch contract; unsupported IDs fail closed.
