# Applications

All first-party application code in this repository belongs under this directory. The repository's shared runtime, provider integrations, governance and operations remain in their own top-level operating folders.

## Application layout

| Area | Purpose | Entry point |
|---|---|---|
| `app-shell/` | Lightweight app-shell page | [app-shell](app-shell/) |
| `workspaces/` | First-party product and OS workspaces | [Workspace index](workspaces/README.md) |

## Workspace groups

1. **Core OS & owner control** — Diamond King Hub, DK Command Dashboard, Kings Trigger Console, Project Spawner and Sovereign Cloud Memory.
2. **Developer quality tools** — Bug Repro Lab, Test Generator and TRTT Issue Radar.
3. **Creator & media** — TRTT Video Studio.
4. **Travel & commerce** — TRTT Travel Affiliate Catalog.
5. **Games & simulation** — TRTT World Racing.
6. **SaaS MVP** — AI Content Engine.

Start with the [workspace index](workspaces/README.md) and [product workspace index](workspaces/products/README.md).

## Placement rules

- Put new first-party user-facing applications under `apps/workspaces/`.
- Keep each independently deployable product in its own named workspace directory.
- Keep shared libraries and orchestration in `engine/`; external provider adapters in `integrations/`.
- Do not move root entrypoints or deployment configuration until every consumer is updated and verified.
- A directory or README is not proof of a complete, deployed or production-ready product.
