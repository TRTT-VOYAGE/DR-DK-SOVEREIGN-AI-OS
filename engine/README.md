# Engine

Shared runtime, AI, orchestration, control-plane and developer infrastructure live here.

## Layout

- [agent-bridge/](agent-bridge/) — agent and workflow bridge services.
- [brain/](brain/) — AI brain implementation.
- [control-plane/](control-plane/) — policy and audit control plane.
- [core/](core/) — shared core and native implementations.
- [modules/](modules/) — reusable skills and tools.
- [src/](src/) — shared engine source.
- [supabase/](supabase/) — Supabase functions, migrations and tests.
- [tools/](tools/) and [types/](types/) — shared utilities and type definitions.

## Placement rule

Place reusable runtime capabilities here; keep product-specific UI in `apps/workspaces/` and provider-specific adapters in `integrations/`.
