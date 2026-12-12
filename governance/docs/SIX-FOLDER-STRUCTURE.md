# Six-folder repository map

The repository is organized around six operating folders. Root-level files remain only where GitHub, application entrypoints, Python imports, build tools or deployment consumers still expect their current paths.

| Folder | Responsibility | Start here |
|---|---|---|
| `apps/` | User-facing application shells and product workspaces | [Workspaces](../../apps/workspaces/README.md) |
| `engine/` | AI brain, shared runtime, control plane, core modules, tools and types | [Engine index](../README.md) |
| `integrations/` | External services, payment adapters, third-party boundaries and curated imports | [Integrations index](../../integrations/README.md) |
| `resources/` | Brand assets, content, editorial resources, examples, templates and wiki | [Resources index](../../resources/README.md) |
| `governance/` | Policies, contracts, documentation, inventories, registries and schemas | [Governance index](../README.md) |
| `operations/` | Archives, benchmarks, memory, migrations, scripts, tests and probes | [Operations index](../../operations/README.md) |

## Placement rules

1. Put new user-facing applications under `apps/workspaces/`.
2. Put shared runtime and reusable orchestration capabilities under `engine/`.
3. Put provider-specific adapters and upstream imports under `integrations/`, preserving licence and provenance evidence.
4. Put non-runtime assets and reusable content under `resources/`.
5. Put policies, contracts, schemas and capability registries under `governance/`.
6. Put operational scripts, tests, dated evidence and retained snapshots under `operations/`.
7. Do not move root entrypoints or deployment configuration until every import, workflow, build and deployment consumer has been updated and verified.

This map describes repository structure only. It is not a claim that every app or integration is deployed or production-ready.
