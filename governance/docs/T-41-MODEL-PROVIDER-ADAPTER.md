# T-41 — Model Provider Adapter

- **Project:** DR-TRTT-OPS-001
- **Canonical trigger:** 41 / `model-provider-adapter`
- **Phase:** 5 — AI Runtime
- **Implementation:** provider-neutral chat contract with one local Ollama adapter
- **Runtime:** disabled by default; no live inference performed by CI
- **Status:** source implementation and CI contract only; local service readiness remains NOT TESTED

## Scope delivered

- `model_provider.py` defines a stable `chat(messages)` and `list_models()` contract, typed configuration and provider error categories.
- `OllamaProvider` implements that contract over Ollama's local `/api/chat` and `/api/tags` endpoints.
- `diamond_brain.py` validates the user message, creates the configured adapter and sends normalized system/user messages through the provider interface.
- `tests/test_model_provider.py` covers configuration, endpoint policy, request/response contracts, failure classification and bounded payload handling.
- `tests/test_diamond_brain.py` verifies that the Brain uses the provider interface rather than a provider-specific SDK path.

## Configuration

Defaults:
- `DRDK_MODEL_PROVIDER=ollama`
- `OLLAMA_URL=http://127.0.0.1:11434`
- `OLLAMA_MODEL=llama3`
- `DRDK_MODEL_TIMEOUT_SECONDS=120`

Only the `ollama` provider is implemented. Its endpoint must be plain HTTP on `localhost`, `127.0.0.1` or `::1`; credentials, URL paths, query strings, fragments, remote hosts and redirects are rejected. Timeout is bounded from 1 to 180 seconds. Request and response sizes are bounded. The adapter does not accept or store API keys.

Unsupported providers (including cloud providers) fail closed; there is no silent fallback to another provider. LangChain is not used as a parallel path, so provider-specific payloads do not bypass the adapter contract.

## Security and privacy boundaries

- No network access occurs during import, configuration validation or CI tests; tests use injected fake transports.
- The production transport targets only the configured loopback origin and refuses redirects.
- No secrets, tokens, private prompts, user data or external model credentials are added to source, logs, registry or GitHub Actions.
- No third-party model is downloaded and no model inference is performed by CI.
- The GitHub workflow has `contents: read` only.
- Model license/terms, actual installed model, local machine availability, inference quality, latency, resource use and device behavior remain NOT TESTED.
- Provider adapter implementation does not enable runtime or authorize cloud processing.

## Validation

Run:
```sh
python -m py_compile model_provider.py diamond_brain.py main.py
python -m unittest tests.test_model_provider tests.test_diamond_brain tests.test_main_health tests.test_main_api -v
```

The repository's Local Brain Starter CI also runs the full Python suite and C native-core sanitizer checks. A passing CI run verifies only the tested source contracts on the CI runner; it is not proof of a running local Ollama instance or production inference.

## Registry numbering reconciliation

The canonical trigger registry identifies ID 41 as `model-provider-adapter` in Phase 5 — AI Runtime. The older 100-trigger architecture document labels item 41 as image provenance under the blog workstream. This numbering conflict is recorded rather than silently treating the older prose index as the active trigger definition. The registry remains the execution lookup for this task; a separate roadmap reconciliation is still needed before the complete 100-item prose index can be treated as aligned.
