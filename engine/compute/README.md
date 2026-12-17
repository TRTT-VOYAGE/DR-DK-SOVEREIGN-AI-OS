# DIAMOND KING Compute Engine — Local-First Foundation

**Status:** merged software foundation; local GPU verification utility is under Owner review in PR #605  
**Owner:** Abu Taher  
**Policy:** Human-governed, AI-assisted, GitHub-verified  
**Runtime default:** `runtime_enabled = false`

## Included modules

| Module | Responsibility | Current boundary |
|---|---|---|
| `contracts.py` | Typed requests, data classes, resource policy and work-unit contracts | No prompts, secrets or customer content in metadata contracts |
| `capabilities.py` | Adapts the existing read-only CPU/RAM/GPU probe | Local facts only; no telemetry upload |
| `router.py` | Deterministic local route decision | Fail-closed; no cloud discovery or fallback |
| `scheduler.py` | Dependency-aware DAG scheduler with bounded concurrency | Registered in-process handlers only; no shell or remote worker execution |
| `orchestrator.py` | Composes preflight and work-unit scheduling | Does not invoke model inference or GitHub mutations |
| `telemetry.py` — `EvidenceLedger` | Redacted in-memory evidence ledger | Process lifetime only |
| `telemetry.py` — `SQLiteEvidenceLedger` | Durable local append-only evidence store | Explicit local path; fixed metadata schema; no network sync |
| `operations/scripts/verify_local_ollama_gpu.py` | Local Ollama preflight and explicit one-shot inference check | Loopback only; no model downloads; VRAM allocation is not GPU-compute proof |

## Persistent evidence and memory boundaries

The SQLite ledger is opt-in: the caller must explicitly construct it with a filesystem path. It creates a local database, applies best-effort owner-only file permissions, rejects duplicate event IDs, and installs SQLite triggers that reject row updates and deletes. The application API exposes append/read/export only.

The ledger stores only the fixed `EvidenceRecord` fields: identifiers, policy/route/status codes, UTC timestamp, latency/cost metadata and GPU evidence booleans. It has no prompt, completion, file-content, credential or arbitrary JSON field.

This is durable local evidence, not a complete cross-device memory service. The repository's separate Sovereign Cloud Memory app and Supabase Edge Function provide an Owner-authenticated persistent memory backend; they are not automatically connected to this compute ledger. No cloud synchronization is enabled by this change.

Append-only triggers protect against accidental application-level edits, not an operating-system administrator deleting or replacing the database file. Backups, encryption-at-rest and multi-device synchronization require separate deployment and security decisions.

## Safe defaults

- `runtime_enabled = false`
- `local_provider_enabled = false`
- `max_concurrency = 1` (maximum supported value: 8)
- `max_cost_usd = 0`
- No cloud API or cloud GPU provider is registered.
- Restricted data is never eligible for this route.
- No automatic external fallback, resource provisioning, model download, driver change or secret access.

## GPU truth boundary

The existing `operations/scripts/compute_readiness_probe.py` reports locally visible CPU/RAM/GPU metadata. A route decision may say `GPU_AVAILABLE_USAGE_NOT_VERIFIED`; this does **not** prove that a runtime used the accelerator.

The existing loopback-only Ollama adapter remains `approved_disabled`. The new verification utility does not change that registry state or enable the compute runtime.

### Local Ollama verification

Run on the machine that hosts Ollama, from the repository root:

```bash
# Read-only preflight; no inference is run.
python operations/scripts/verify_local_ollama_gpu.py

# Explicitly run one minimal inference with an already-installed model.
python operations/scripts/verify_local_ollama_gpu.py --run-inference --model "YOUR_INSTALLED_MODEL"
```

The verifier connects only to `127.0.0.1:11434`. It never starts Ollama, downloads a model, changes drivers, contacts a cloud service or enables the provider registry. The inference mode is opt-in and uses a fixed, non-sensitive test prompt. It records no prompt or model response.

If Ollama reports `size_vram > 0` for the loaded model, the report says `gpu_vram_allocated = true`. This is evidence of model VRAM allocation—not proof of active GPU compute utilization. `gpu_compute_usage_confirmed` therefore remains false. Vendor-level utilization sampling and Owner-device read-back are still required before claiming actual GPU compute usage.

On Android/Termux, this Ollama verifier is not an Android GPU driver or accelerator test. The existing read-only readiness probe may identify Android GPU metadata, but it does not establish an Android-compatible inference runtime.

## Validation

From the repository root:

```bash
python -m unittest operations.tests.test_compute_readiness_probe -v
python -m unittest operations.tests.test_compute_engine -v
python -m unittest operations.tests.test_local_ollama_gpu_verification -v
```

The GPU verification tests use a fake local API transport. They verify the default no-inference path, explicit inference gating, installed-model requirement and fail-closed response handling. They do not contact Ollama or validate the Owner's physical device.

## Activation boundary

This foundation is not an always-on daemon. Runtime activation, local Ollama enablement, cloud API use, cloud GPU provisioning, provider/account selection, spending limits, secrets, deployment and production rollout remain separate Owner decisions. No GPU is claimed active until a workload has run on the Owner's device and its accelerator usage has been independently observed.
