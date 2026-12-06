# T-49 — Model Usage Meter

- **Canonical trigger:** 49 / `model-usage-meter`
- **Phase:** 5 — AI Runtime
- **Repository:** `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`
- **Implementation mode:** deterministic local CI contract; runtime remains opt-in and disabled by default.

## Delivered contract

`model_usage_meter.py` provides a thread-safe, bounded, in-process aggregate meter. It records provider/model labels, request count, provider-reported input/output token counts and optional provider-reported duration. It does not accept or retain prompts, completions, user identifiers, request IDs, IP addresses, credentials or other request content.

The local Ollama adapter can receive an explicitly injected `ModelUsageMeter`. It records a sample only when the provider response contains valid non-negative integer `prompt_eval_count` and `eval_count` fields. Missing or malformed usage metadata is not converted into fabricated zero counts. The existing `ask_brain` API accepts an optional meter; no global meter or implicit persistence is created.

## Accuracy and cost boundary

- Token counts are provider-reported Ollama evaluation counts, not locally estimated counts.
- Duration is recorded only when Ollama returns a valid non-negative integer `total_duration` (nanoseconds).
- No price table, currency, charge, invoice or billing amount is inferred. Cost estimation is explicitly unavailable until an Owner-approved, sourced provider pricing configuration exists.
- Aggregates are held in process memory only and disappear when the process exits. No database, file, telemetry endpoint or external service is contacted.

## Safety

- Provider/model series cardinality is bounded (default 64; maximum 256).
- Counters reject booleans, negative values, non-integers and values above the safe-integer limit; overflow fails closed.
- The meter is opt-in through dependency injection. Existing callers remain unchanged when no meter is supplied.
- This change does not enable model inference, activate runtime, add cloud providers, or change deployment configuration.
- Registry `owner_approval_required` remains `true`; T-49 is implemented for deterministic CI only and is not added to `active_trigger_ids`.

## Verification

Run:

```sh
python -m py_compile model_usage_meter.py model_provider.py diamond_brain.py
python -m unittest tests.test_model_usage_meter tests.test_model_provider tests.test_diamond_brain -v
python -m unittest discover -s tests -p 'test_*.py' -v
```

CI uses fake provider transports. Live Ollama availability, real model responses, local hardware behavior and production usage collection remain **NOT TESTED**.
