# Hybrid AI Compute Plane — Architecture Blueprint

- **Project:** DR-TRTT-OPS-001
- **System:** DR-DK SOVEREIGN AI OS
- **Owner:** Abu Taher
- **AI execution role:** Diamond King — scoped worker under Owner direction
- **Status:** Proposed architecture; implementation and activation require separate Owner approval
- **Runtime default:** `runtime_enabled = false`

> **HUMAN-GOVERNED · AI-EXECUTED · GITHUB-VERIFIED**

## 1. Purpose

Define a safe, provider-neutral compute architecture that can use:

1. **Local inference** — a model served on the Owner-controlled device or server, initially through the existing loopback-only Ollama adapter.
2. **Cloud model APIs** — remote inference services, only after a provider adapter, privacy review, cost limit and explicit Owner approval exist.
3. **Cloud GPU compute** — rented GPU machines or managed GPU workloads for workloads that need controllable compute rather than a hosted model API.
4. **CPU-only operation** — a reduced-capability path when no compatible GPU is available.

This is an architecture proposal. It does not enable cloud inference, rent a GPU, add credentials, change the existing local-only provider, or claim that any provider is connected.

## 2. Current verified baseline and boundary

The current repository already contains:

- `model_provider.py`: a provider-neutral chat interface with one local Ollama implementation.
- `diamond_brain.py`: prompt validation and dispatch through the model-provider interface.
- `runtime_fallback.py`: opt-in fallback across explicitly configured local Ollama models only.
- `operations/tests/test_model_provider.py`: fake-transport tests for local provider configuration, request/response contracts and failure handling.
- `governance/registry/engine-map.json`: an engine registry whose default runtime is disabled and whose local Diamond Brain / Ollama entries are not enrolled for live execution.
- `governance/docs/T-41-MODEL-PROVIDER-ADAPTER.md` and `governance/docs/T-50-RUNTIME-FALLBACK-CONTROLLER.md`: existing implementation boundaries.

The current provider rejects non-loopback endpoints and unsupported providers. This blueprint preserves that behavior until a separately reviewed implementation changes it. Cloud support is therefore **PLANNED / NOT IMPLEMENTED**.

## 3. Important distinction: Cloud AI API vs Cloud GPU

These are different service models and must not be represented as interchangeable:

| Mode | What is rented/used | Who operates the model runtime? | Typical control |
|---|---|---|---|
| Local model | Owner's local CPU/GPU and memory | Owner-controlled local runtime | Highest local infrastructure control |
| Hosted Cloud AI API | Inference endpoint; provider operates model infrastructure | Provider | API contract, data terms, region and account controls |
| Cloud GPU compute | GPU VM/container/cluster; OS-AI deploys or runs an approved workload | Owner's workload on provider infrastructure | More infrastructure control, more operational responsibility |
| CPU-only | Local CPU | Owner-controlled local runtime | Lower throughput, no GPU requirement |

A hosted AI API does not necessarily expose a GPU, GPU type or VRAM allocation. A cloud GPU instance does not automatically include a model, serving stack or secure application. The adapter and evidence model must record which service type is actually used.

## 4. Target architecture

```text
Owner Request
    |
    v
DR-DK Control Plane
    |-- identity, scope and policy validation
    |-- data classification and consent gate
    |-- budget / timeout / capability limits
    |
    v
Compute Router (policy decision only)
    |-- LOCAL -> Local Model Adapter -> Ollama (loopback)
    |-- CLOUD_API -> Approved Hosted Model Adapter
    |-- CLOUD_GPU -> Approved GPU Workload Adapter
    |-- CPU_ONLY -> Local CPU-compatible runtime
    |
    v
Response Validation + Safety Policy
    |
    v
Redacted Evidence Ledger -> GitHub PR / audit record
```

The router chooses only among explicitly enabled registry entries. It must not discover arbitrary endpoints, install models, create cloud resources, or switch trust boundaries by itself.

## 5. Proposed repository layout

The following is a **target layout**, not a claim that these folders or adapters already exist. Create each implementation path only in a separately authorized implementation PR.

```text
DR-DK-SOVEREIGN-AI-OS/
├── engine/
│   ├── compute/
│   │   ├── README.md
│   │   ├── router/
│   │   │   ├── policy.py
│   │   │   └── decision.py
│   │   ├── scheduler/
│   │   │   ├── capabilities.py
│   │   │   └── resource_policy.py
│   │   ├── contracts/
│   │   │   ├── model_request.py
│   │   │   └── provider_result.py
│   │   └── telemetry/
│   │       └── redacted_metrics.py
│   └── README.md
├── integrations/
│   └── ai-inference/
│       ├── README.md
│       ├── local/
│       │   └── ollama/
│       │       └── README.md
│       ├── hosted-api/
│       │   └── <owner-approved-provider>/
│       │       └── README.md
│       └── cloud-gpu/
│           └── <owner-approved-provider>/
│               └── README.md
├── governance/
│   ├── registry/
│   │   └── model-providers.json
│   └── schemas/
│       ├── model-request.schema.json
│       ├── provider-capability.schema.json
│       └── compute-evidence.schema.json
└── operations/
    ├── scripts/
    │   └── compute-preflight.py
    └── tests/
        └── compute-routing/
            ├── test_policy_routing.py
            ├── test_privacy_gates.py
            ├── test_cost_gates.py
            └── test_provider_contracts.py
```

### Placement rules

- `engine/compute/` owns provider-neutral routing, policy decisions, capability evaluation and redacted telemetry.
- `integrations/ai-inference/` owns provider-specific adapters, SDKs, API details, provenance and licence notes.
- `governance/registry/` owns the explicit provider allowlist and activation state; it must contain identifiers and policy metadata only, never secret values.
- `governance/schemas/` owns machine-readable contracts and validation schemas.
- `operations/tests/` owns deterministic fake-provider tests; tests must not call live providers or create paid resources.
- Existing `model_provider.py`, `diamond_brain.py` and `runtime_fallback.py` remain the current implementation until a later migration is reviewed and tested. Do not duplicate or silently replace them.

## 6. Module responsibilities

| Module | Responsibility | Must not do |
|---|---|---|
| Compute Router | Select an enabled route using policy and request metadata | Invent providers or bypass privacy/cost gates |
| Capability Detector | Read available CPU/GPU runtime capabilities when locally available | Install drivers, upload diagnostics or change machine settings |
| Resource Policy | Apply memory, VRAM, context, timeout and concurrency limits | Assume a GPU exists because a provider is listed |
| Local Adapter | Call the existing loopback-only local model service | Accept remote URLs or credentials |
| Hosted API Adapter | Call one specifically approved API contract | Forward private data without an explicit data gate |
| Cloud GPU Adapter | Submit/monitor an approved workload in an approved account/region | Provision, resize or incur charges without separate approval |
| Response Validator | Enforce response size, shape and policy checks | Treat provider output as trusted instructions |
| Evidence Writer | Record redacted routing and execution metadata | Store prompts, completions, secrets or customer records |

## 7. Routing policy

Routing is a deterministic policy decision, not an unconstrained AI choice.

1. Validate Owner authorization, task scope and repository identity.
2. Classify data before any provider selection:
   - `PUBLIC`: may be considered for an approved cloud route.
   - `INTERNAL`: local by default; cloud only with explicit Owner-approved policy and provider terms.
   - `CONFIDENTIAL`: local-only unless the Owner approves a documented exception after privacy/security review.
   - `RESTRICTED`: do not send to external inference or external GPU workloads.
3. Check provider state, capability, allowed region, timeout, request limits and maximum cost.
4. Prefer the least-cost eligible route; free/no-cost is the default.
5. If no eligible route exists, return a typed blocked/unavailable result. Do not silently relax policy.
6. Re-check the policy before every external call and before every cloud resource lifecycle action.

No automatic local-to-cloud failover is permitted. A local outage must not cause private prompts or files to be sent to a remote provider.

## 8. GPU and resource capability model

The capability contract may describe:

- `compute_mode`: `cpu`, `local_gpu`, `hosted_api`, or `cloud_gpu`.
- `accelerator_vendor`: informational value such as NVIDIA, AMD, Apple or unknown.
- `accelerator_runtime`: optional runtime such as CUDA, ROCm, Metal or unknown.
- `vram_bytes`: measured value when available; otherwise null.
- `system_memory_bytes`: measured value when available; otherwise null.
- `model_id`, `model_license_ref`, `context_limit`, `max_request_bytes`.
- `region`, `data_residency`, `estimated_cost`, `currency`, `cost_limit`.
- `timeout_seconds`, `concurrency_limit`, `provider_status`.

Unknown values remain unknown; do not infer a GPU model, VRAM, location, price or performance. Hardware discovery is read-only and optional. A CPU-compatible mode remains available where technically supported.

## 9. Provider registry lifecycle

Each provider record should use a controlled lifecycle:

- `candidate`: identity/provenance research only.
- `review_required`: security, privacy, licence, terms, region and cost review incomplete.
- `approved_disabled`: Owner-approved for a future scoped implementation, but not active.
- `active`: explicitly enabled for a documented use case and bounded account/region.
- `suspended`: disabled pending review or incident response.
- `retired`: no longer eligible for routing.

Every entry must include provider ID, service type, adapter path, source/provenance, licence/terms reference, supported regions, data handling classification, cost model, capability declaration, approval record reference and status. No credentials or secret values belong in this registry.

The registry must default to no cloud provider active. Adding a provider entry is not itself permission to call it.

## 10. Security, privacy and cost gates

- `runtime_enabled = false` remains the default until a separate activation decision.
- Cloud routing is disabled unless an exact provider, service type, region, data class and purpose are approved.
- No secrets in source, registry, issues, PRs, logs, test fixtures or evidence artifacts.
- Use the approved runtime secret manager and least-privilege credentials only after a separate implementation and security review.
- No prompts, completions, uploaded files, personal data or customer records in telemetry.
- Evidence may include provider ID, model ID, route decision code, policy version, timestamp, latency, request/response byte counts, token counts if supplied, cost estimate/actual if supplied, and outcome category.
- No paid GPU/API use, trials, resource provisioning or persistent cloud resources without explicit Owner approval and a defined spending ceiling.
- Enforce request/response size, timeout, concurrency and retry bounds.
- Never retry policy, authentication, validation or malformed-response failures as if they were transient outages.
- Provider output is untrusted data and cannot grant tools, permissions or approval.

## 11. Failure and fallback behavior

- Local provider unavailable: return a clear unavailable result; do not route externally.
- GPU not present or insufficient VRAM: use an explicitly permitted CPU/local mode or return a capability error.
- Cloud provider unavailable: return a typed unavailable result; do not silently switch provider, region or account.
- Cost limit exceeded: block before submission.
- Privacy classification missing or unknown: block external routing.
- Credentials missing/invalid: fail closed; never print or echo credential material.
- Provider response invalid or oversized: reject it; do not treat it as a valid completion.
- Cloud GPU job timed out: use a bounded cancellation/status policy only after the workload lifecycle is implemented and approved; do not leave untracked resources running.

## 12. Evidence and audit contract

For every future routed execution, record a redacted evidence item containing:

- task/evidence ID and repository commit or configuration version;
- provider ID, service type, model/workload ID and route decision;
- policy version, data classification and approval reference;
- region and capability facts actually returned by the provider;
- start/end timestamps, latency, usage/cost fields when actually supplied;
- result status and typed failure category.

Do not record raw prompts, completions, files, personal data, tokens, authorization headers or private customer content. Evidence records are audit aids, not proof of model correctness or production readiness.

## 13. Implementation sequence and acceptance gates

| Phase | Deliverable | Acceptance evidence | State |
|---|---|---|---|
| 0. Architecture | This blueprint and reviewed contracts | Owner review; scope and threat model | PROPOSED |
| 1. Local baseline | Preserve and test current Ollama adapter | Existing fake-transport tests; local runtime separately tested | PARTIAL |
| 2. Provider contracts | Request/result/capability schemas and registry validator | Schema tests; invalid states rejected | TODO |
| 3. Local compute detection | Read-only CPU/GPU/VRAM capability probe | Synthetic tests; real hardware check separately labelled | TODO |
| 4. Deterministic router | Policy-only local/CPU route selection | Fake providers; privacy and cost gate tests | TODO |
| 5. Hosted API adapter | One exact Owner-approved provider | Terms/privacy review; secret handling; fake tests; explicit activation | BLOCKED pending provider approval |
| 6. Cloud GPU adapter | One exact Owner-approved infrastructure provider | Cost ceiling; region; workload isolation; cleanup and cancellation tests | BLOCKED pending provider approval |
| 7. Controlled activation | Narrow use case and bounded rollout | Owner approval, runtime evidence, rollback procedure | WAITING FOR OWNER |

A documentation PR does not complete these implementation phases. Live inference, GPU availability, provider quality, latency, model licensing and production security remain NOT TESTED until separately verified.

## 14. Validation plan for future implementation

- Unit tests for route selection, data classification, allowlists, provider states, cost ceilings and timeout bounds.
- Contract tests using fake local, hosted API and GPU adapters; no network calls in CI.
- Negative tests proving private/restricted data cannot reach cloud routes.
- Tests proving provider failure cannot cause an unauthorized route or region change.
- Tests proving no secret values or raw content enter logs/evidence.
- Static checks for registry schema, default-disabled state and prohibited endpoint patterns.
- Separate manual evidence for actual local GPU/VRAM detection and any approved provider's live behavior.
- Review dependency provenance, model licence and service terms before adoption.

## 15. Decision summary

**Recommended target:** a hybrid-ready architecture with local-first execution, CPU fallback where supported, and cloud routes available only as explicitly approved adapters.

**Not authorized by this blueprint:** enabling runtime, selecting a paid provider, sending data to a cloud API, provisioning GPU infrastructure, adding credentials, changing account settings, merging, releasing or deploying.

**Owner decision required before implementation of any cloud route:** exact provider/service, permitted data classes, region, budget ceiling, account boundary and intended workload.

**Truth statement:** This document defines a proposed architecture and target folder layout. It does not establish that cloud AI, cloud GPU, hardware detection, automatic routing or hybrid execution is implemented or operational.
