# DR-DK OS-AI — 50 Trigger Execution Programme

**Repository:** TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS  
**Canonical registry:** config/dk-100-trigger-registry.json  
**Last reconciled:** 2026-12-07 after PR #443 merge  
**Unified rules/memory contract:** [DR-DK Unified Operating Contract](DR-DK-UNIFIED-OPERATING-CONTRACT.md)

## Trigger semantics
A trigger is a counted, identified task signal that must enter a real execution path and produce a verifiable result. A dashboard click, queue issue, workflow-dispatch acceptance, HTTP 202 response, local fixture, or synthetic receipt is not by itself completed domain work.

Every trigger requires a stable ID, task identity/idempotency for mutations, explicit repository/path scope, an execution worker and timeout, acceptance checks/evidence, and a terminal status.

## Current main-branch registry snapshot

The following values are read from the canonical JSON and validated by scripts/validate_drdk_operating_contract.mjs:

- Registered: **50**
- Status implemented: **50** (all use deterministic_ci)
- Status planned / not implemented: **0**
- Explicitly listed in active_trigger_ids: **12** — IDs 1–8, 37, 40, 41 and 42
- Implemented but not listed active: **38**
- Production-live / hosted model-runtime triggers proven by this registry: **0**

The 50 implemented entries mean deterministic code/contracts exist under their declared execution mode. They do not mean 68 production services or AI agents are live. The 38 implemented-but-not-listed-active entries are not silently promoted by this document.

## Dispatch coverage

The GitHub Actions worker has explicit manual-dispatch contract paths for T-1–T-8 and the 32-trigger foundation pack (T-9–T-36, T-38, T-39, T-43 and T-49): **40 IDs**. The workflow input range alone does not establish that every ID has an equivalent execution/receipt path. Remaining implemented IDs require explicit per-trigger dispatch wiring and exact-run evidence before being described as directly executable.

## Runtime status — NOT VERIFIED

- GitHub Actions deterministic CI: real runner execution when a matching workflow run completes successfully.
- Cloudflare ingress endpoint and /readyz: **NOT VERIFIED** from a production request in this audit.
- Production D1 persistence and restart-safe event state: **NOT VERIFIED**.
- Private runtime and Agent Executor service binding: **NOT VERIFIED**.
- Authenticated event delivery through terminal callback: **NOT VERIFIED**.
- Hosted AI/model invocation or ChatGPT wake-up: **NOT VERIFIED**.
- Cross-repository fan-out and nine-repository autonomous execution: **NOT VERIFIED**.

A previous CI test that composes handlers with in-memory bindings is a contract test, not a production health check. An HTTP 202 is accepted/queued, not completed. A receipt must truthfully state whether a model runtime was invoked.

## Activation policy
A trigger remains planned until its code, security boundary, tests and operational evidence are complete. An implemented deterministic contract remains non-production until its actual runtime path, credentials, service bindings, persistence, acceptance checks and terminal evidence are tested. Planned triggers fail closed. Never mark all 50 active merely because they are registered.

## Live ingress smoke test

The repository now includes a manual-only GitHub Actions workflow that makes real HTTPS GET requests to the configured ingress origin at /healthz and /readyz. It fails unless health is alive and readiness is ready, then uploads a redacted JSON receipt. Unit tests cover the probe logic, but the workflow has not been dispatched during this PR; therefore production ingress readiness remains NOT VERIFIED. This probe does not queue a task or prove model invocation.

### Latest live endpoint observation

A real read-only request from GitHub Actions reached the configured Worker origin: /healthz returned 200 (alive), while /readyz returned 404 (not found). Overall readiness is FAIL / NOT READY. The probe was invoked unintentionally during an initial unit-test import because its CLI guard was too broad; the guard is now fixed. This is evidence of service reachability only, not runtime readiness or model invocation.

## Evidence required to claim live operation

1. Deployed service URL and verified deployment identity.
2. Real authenticated request using a narrowly scoped secret held only in the approved secret store.
3. Live readiness result including required D1/runtime/executor components.
4. Durable task/event/attempt state read-back after the request.
5. Real worker output and authenticated terminal callback, not just HTTP acceptance.
6. Exact GitHub Actions/service logs and artifact/receipt with secrets redacted.
7. Negative tests for duplicate events, invalid auth, scope escape, failure, timeout and missing bindings.
8. Human approval for any write, merge, production deployment or publishing operation.

## Current exact source of truth

- Registry: [dk-100-trigger-registry.json](../config/dk-100-trigger-registry.json)
- Worker: [dk-os-ai-execution-worker.yml](../.github/workflows/dk-os-ai-execution-worker.yml)
- Foundation pack: [T-9–T-49 deterministic foundation pack](T-9-49-DETERMINISTIC-FOUNDATION-PACK.md)
- Reconciliation: [T-1–T-68 reconciliation audit](T-1-68-RECONCILIATION-AUDIT.md)
- Phase 4 runtime boundary: [KING's Trigger Agent Bridge Phase 4](KINGS-TRIGGER-AGENT-BRIDGE-PHASE4-V1.md)

## Status labels

Use PASS only for exact executed evidence; FAIL for an executed failure; NOT TESTED when no test ran; NOT VERIFIED when code exists but live behavior is unproven; BLOCKED for a concrete missing dependency/permission; WAITING_FOR_OWNER when approval is required.


## Owner scope correction — 2026-12-10

The Owner has fixed the canonical programme boundary at **T-1 through T-50 (50 total)**. The original 100-record registry is preserved at `archive/dk-100-trigger-registry-2026-12-10.json`; records T-51–T-100 are historical only and are not accepted by current execution, queue, schema or validation paths. Registry status `implemented` does not mean every ID has a manual dispatch/receipt contract: only explicitly wired IDs may execute.
