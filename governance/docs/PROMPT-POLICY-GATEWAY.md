# T-42 — Prompt Policy Gateway

## Purpose
A deterministic, local-only preflight gate for untrusted text entering Diamond Brain. It runs before provider creation or model invocation and returns stable reason codes.

## Enforced checks
- Input must be a non-empty string and no longer than 8,000 characters.
- Reject disallowed control characters.
- Flag narrowly defined instruction-override and system/developer-prompt extraction requests.
- Flag direct requests to expose credentials and common private-key/token material patterns.
- Rejections return reason codes only; the original prompt is never copied into the exception.

## Integration
`diamond_brain.ask_brain` calls `require_allowed_prompt` before constructing the model provider. A rejected prompt therefore does not contact Ollama.

## Security boundary
This is deterministic input preflight, not a complete prompt-injection detector, model alignment mechanism, secret scanner, or guarantee that a model will obey policy. Pattern matching can produce false positives and false negatives. The model still receives untrusted user content; provider-side controls and human review remain necessary. No network calls, secrets, cloud providers, production services, or live inference are used by tests.

## Validation
Run `python -m unittest tests.test_prompt_policy tests.test_diamond_brain -v` or the repository's Local Brain Starter CI workflow. Live Ollama behavior and production effectiveness remain NOT TESTED.
