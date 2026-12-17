# DIAMOND KING Compute Engine — Local-First Foundation

**Status:** merged software foundation; persistent local evidence follow-up is under Owner review  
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

The existing `operations/scripts/compute_readiness_probe.py` can report locally visible GPU metadata. A route decision may say `GPU_AVAILABLE_USAGE_NOT_VERIFIED`; this means hardware metadata was detected and local GPU use was policy-allowed. It does **not** prove that Ollama or another runtime actually used the accelerator.

The repository already contains a loopback-only Ollama adapter in `model_provider.py`, but its registry state remains `approved_disabled` and the compute policy defaults to disabled. Actual GPU execution requires the Owner's device to have a compatible GPU, driver/runtime and model configured, followed by a real inference workload and device-side utilization evidence. CI synthetic tests cannot establish any of those facts about the Owner's hardware.

## Validation

From the repository root:

```bash
python -m unittest operations.tests.test_compute_readiness_probe -v
python -m unittest operations.tests.test_compute_engine -v
```

The compute-engine tests use synthetic capabilities and fake handlers. The SQLite tests use temporary local databases and verify persistence after reopen, duplicate rejection and update/delete protection. They do not contact providers, run inference, provision cloud resources or validate the Owner's physical device.

## Activation boundary

This foundation is not an always-on daemon. Runtime activation, local Ollama enablement, cloud API use, cloud GPU provisioning, provider/account selection, spending limits, secrets, deployment and production rollout remain separate Owner decisions. No GPU is claimed active until a workload has run on the Owner's device and its accelerator usage has been independently observed.
