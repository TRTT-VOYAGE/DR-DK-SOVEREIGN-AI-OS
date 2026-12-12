# OS-AI App Center

All first-party application source is grouped into six domain folders. Each product has its own directory; no app source is left loose at the domain root.

| Domain | Workspaces |
|---|---|
| [Core OS](core-os/) | Diamond King Hub, DK Command Dashboard, Kings Trigger Console, Project Spawner, Sovereign Cloud Memory, DR-DK App Shell |
| [Developer Tools](developer-tools/) | Bug Repro Lab, Test Generator, TRTT Issue Radar |
| [Creator & Media](creator-media/) | TRTT Video Studio |
| [Travel & Commerce](travel-commerce/) | TRTT Travel Affiliate Catalog |
| [Games & Simulation](games-simulation/) | TRTT World Racing |
| [SaaS MVP](saas-mvp/) | AI Content Engine |

## Architecture boundaries

- `engine/` owns shared runtime, control plane and common modules.
- `integrations/` owns external provider adapters.
- `governance/` owns policies, registries, navigation and schemas.
- `resources/` owns reusable assets and reference materials.
- `operations/` owns scripts, probes and tests.
- This layout does not imply a workspace is complete, deployed or production-ready. Preserve source provenance, licences, security boundaries and owner approval.
