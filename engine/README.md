# Engine

Shared runtime, AI, orchestration, control-plane and developer infrastructure live here.

## Layout

- [agent-bridge/](agent-bridge/) — agent and workflow bridge services.
- [brain/](brain/) — AI brain implementation.
- [compute/](compute/) — implemented local-first contracts, read-only capability adaptation, fail-closed routing, bounded DAG scheduling and redacted in-memory evidence. Runtime and provider activation remain disabled; see the [Hybrid AI Compute Plane Blueprint](../governance/docs/HYBRID-AI-COMPUTE-PLANE-BLUEPRINT.md).
- [control-plane/](control-plane/) — policy and audit control plane.
- [core/](core/) — shared core and native implementations.
- [modules/](modules/) — reusable skills and tools.
- [src/](src/) — shared engine source.
- [supabase/](supabase/) — Supabase functions, migrations and tests.
- [tools/](tools/) and [types/](types/) — shared utilities and type definitions.

## Placement rule

Place reusable runtime capabilities here; keep product-specific UI in `apps/workspaces/` and provider-specific adapters in `integrations/`.

## Compute architecture boundary

The Hybrid AI Compute Plane is a proposal only. The existing `model_provider.py` remains local Ollama-only, and `runtime_enabled = false` remains the default. Do not infer cloud-provider approval or GPU availability from the proposed layout.
