# DIAMOND KING Compute Engine — Local-First Foundation

**Status:** implementation proposal in a feature-branch PR; runtime remains disabled  
**Owner:** Abu Taher  
**Policy:** Human-governed, AI-assisted, GitHub-verified

## Included modules

| Module | Responsibility | Current boundary |
|---|---|---|
| `contracts.py` | Typed requests, data classes, resource policy and work-unit contracts | No prompts, secrets or customer content in metadata contracts |
| `capabilities.py` | Adapts the existing read-only CPU/RAM/GPU probe | Local facts only; no telemetry upload |
| `router.py` | Deterministic local route decision | Fail-closed; no cloud discovery or fallback |
| `scheduler.py` | Dependency-aware DAG scheduler with bounded concurrency | Registered in-process handlers only; no shell or remote worker execution |
| `orchestrator.py` | Composes preflight and work-unit scheduling | Does not invoke model inference or GitHub mutations |
| `telemetry.py` | Redacted in-memory evidence ledger | Metadata only; no prompt/completion storage |

## Safe defaults

- `runtime_enabled = false`
- `local_provider_enabled = false`
- `max_concurrency = 1` (maximum supported value: 8)
- `max_cost_usd = 0`
- No cloud API or cloud GPU provider is registered.
- Restricted data is never eligible for this route.
- No automatic external fallback, resource provisioning, model download, driver change or secret access.

## GPU truth boundary

The existing `operations/scripts/compute_readiness_probe.py` can report locally visible GPU metadata. A route decision may say `GPU_AVAILABLE_USAGE_NOT_VERIFIED`; this means hardware metadata was detected and local GPU use was policy-allowed. It does **not** prove that Ollama or another runtime actually used the accelerator. Actual GPU execution requires a separately approved runtime/provider adapter and device-side verification.

## Validation

From the repository root:

```bash
python -m unittest operations.tests.test_compute_readiness_probe -v
python -m unittest operations.tests.test_compute_engine -v
```

These tests use synthetic capabilities and fake handlers. They do not contact providers, run inference, provision cloud resources or validate the Owner's physical device.

## Activation boundary

This foundation is intentionally not an always-on daemon. Runtime activation, local Ollama enablement, cloud API use, cloud GPU provisioning, provider/account selection, spending limits, secrets, deployment and production rollout remain separate Owner decisions.
