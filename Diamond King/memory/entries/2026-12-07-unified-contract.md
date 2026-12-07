# Unified rules, memory and trigger contract — evidence entry

**Marker:** drdk-unified-operating-contract-20261207  
**Repository:** TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS  
**Branch:** feature/unified-rules-memory-trigger-contract-20261207  
**Status at authoring:** IN_PROGRESS until exact-head CI and read-back are complete.

## Owner request
Consolidate all operating-rule sources, canonical memory references and trigger registry/dispatch boundaries into one real PR. Do not present a mock dashboard or deterministic CI as a live production AI runtime.

## Verified baseline
- 100 trigger IDs registered.
- 68 implemented status records; all 68 use deterministic_ci.
- 32 planned records.
- 12 IDs explicitly active (1–8, 37, 40–42).
- 56 implemented but not listed active.
- 40 IDs have explicit manual-dispatch contract paths (T-1–T-8 plus the 32-trigger foundation pack).
- Production Cloudflare ingress, D1, private runtime, Agent Executor, hosted model runtime, ChatGPT wake-up and cross-repository fan-out: NOT VERIFIED.

## Canonical sources
- docs/DR-DK-MASTER-OPERATING-PROMPT.md
- docs/DR-DK-OWNER-AUTHENTICITY-ANTI-FABRICATION.md
- wiki/Governance.md
- docs/DR-DK-GITOPS-AND-HEADLESS-CONTENT-PIPELINE.md
- docs/SECURITY-BASELINE.md
- docs/LICENSE-AND-PROVENANCE.md
- docs/DR-DK-CORE-CAPABILITY-PILLARS.md
- config/dk-100-trigger-registry.json
- Diamond King/memory/trtt_memory_log.md (append-only)
- Diamond King/diamond-king-chatgpt6.html (historical HTML trace)

## Integrity rule
This entry supplements rather than rewrites earlier memory. The canonical log receives this same record as an append-only addition. No credentials or secret values are included.

## Live runtime evidence path

A manual-only workflow, .github/workflows/live-runtime-smoke-test.yml, now performs actual HTTPS GET requests to /healthz and /readyz on the deployed ingress origin. It is read-only and writes a non-secret artifact. Unit tests are included, but the workflow itself has not been dispatched. Production readiness therefore remains NOT TESTED / NOT VERIFIED. No model invocation, task enqueue, production mutation or deployment is claimed.

## Live endpoint evidence — NOT READY

A real read-only GitHub Actions request to the configured Worker origin returned /healthz HTTP 200 (alive) and /readyz HTTP 404 (not found). Overall readiness is FAIL / NOT READY. The first unit-test run accidentally invoked the CLI because its direct-entry guard matched the Node test runner; the guard is corrected to compare import.meta.url with pathToFileURL(process.argv[1]). No task was queued, no production data was changed and no model was invoked. Exact-head CI and a deliberate manual workflow run remain pending.
