# Applications

All application code is grouped under six domain folders in [`workspaces/`](workspaces/README.md). No standalone application source is kept beside the domain folders.

| Domain | Contains |
|---|---|
| [Core OS](workspaces/core-os/) | OS interfaces, owner controls and shared app shell |
| [Developer Tools](workspaces/developer-tools/) | Bug Repro Lab, Test Generator, Issue Radar |
| [Creator & Media](workspaces/creator-media/) | TRTT Video Studio |
| [Travel & Commerce](workspaces/travel-commerce/) | Travel Affiliate Catalog |
| [Games & Simulation](workspaces/games-simulation/) | TRTT World Racing |
| [SaaS MVP](workspaces/saas-mvp/) | AI Content Engine |

## Boundaries

- Shared runtime and orchestration stay in `engine/`.
- External service adapters stay in `integrations/`.
- Governance, resources and operations stay in their respective top-level folders.
- Each product keeps its own source, tests, migrations, licence notices and deployment configuration together.
- Root entrypoints and deployment configs remain at root until every consumer is updated and verified.
