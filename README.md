# OS-AI Repository Map

## Six operating folders

| Folder | Responsibility |
|---|---|
| `apps/` | Application shells and product workspaces |
| `engine/` | AI brain, runtime, control plane, core modules, shared tools and types |
| `integrations/` | External services, adapters and third-party source boundaries |
| `resources/` | Brand assets, content, editorial, examples, templates and wiki |
| `governance/` | Policies, contracts, docs, navigation, registries, schemas and platform configuration |
| `operations/` | Archives, benchmarks, memory, migrations, scripts, tests and probes |

GitHub's required `.github/` directory and repository entrypoint/metadata files remain at the root so Actions, Pages and repository governance continue to work. Runtime entrypoint files at the root are intentionally retained until their deployment and import paths are migrated and tested.

## Truth boundary
This is a structural organization, not a claim that every service is live or production-ready. Preserve source provenance, licences, tests and owner approval boundaries.
