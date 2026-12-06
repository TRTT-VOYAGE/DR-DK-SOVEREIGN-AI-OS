# T-50 — Runtime Fallback Controller

- **Canonical trigger:** 50 / `runtime-fallback-controller`
- **Canonical source:** `config/dk-100-trigger-registry.json`
- **Phase:** 5 — AI Runtime
- **Implementation mode:** deterministic CI contract; runtime fallback remains disabled by default.

## Numbering reconciliation

The older `docs/DR-DK-100-TRIGGER-ARCHITECTURE.md` lists item 50 as “category/audience” in its product-factory sequence. The canonical trigger registry explicitly assigns ID 50 to `runtime-fallback-controller`. Following the repository's existing registry-first execution convention, this implementation follows the canonical registry and records the architecture-document mismatch rather than silently rewriting either roadmap.

## Behavior

- Diamond Brain uses its existing primary local Ollama model.
- Fallback models are accepted only through an explicit optional argument; the default is an empty list.
- At most three fallback model names are allowed.
- Fallbacks use the same configured local Ollama provider, loopback host and endpoint as the primary model. There is no provider, host, endpoint, credential or trust-boundary change.
- The next fallback is attempted only when the previous provider raises `ProviderUnavailableError`.
- Invalid responses, policy errors, configuration errors and other application exceptions fail closed; they do not trigger a retry.
- Model names are validated; duplicate names and the primary model repeated as a fallback are rejected.
- The controller does not persist prompts, completions, identifiers or attempt logs.

## Safety and activation

- Empty fallback list is the default and preserves existing behavior.
- No environment variable or global setting silently enables fallback.
- No cloud provider, remote host, API key, external service, automatic provider switching or deployment is introduced.
- Registry owner approval remains required. T-50 is not added to `active_trigger_ids`.
- CI uses fake providers only; no live Ollama request is made.

## Verification

```sh
python -m py_compile runtime_fallback.py diamond_brain.py
python -m unittest tests.test_runtime_fallback tests.test_diamond_brain tests.test_model_provider -v
python -m unittest discover -s tests -p 'test_*.py' -v
```

Live Ollama availability, installed fallback models, device behavior, failover latency, model quality and production operation remain **NOT TESTED**.
