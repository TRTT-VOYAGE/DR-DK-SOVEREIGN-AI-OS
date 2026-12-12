# Applications

First-party applications are grouped into six business and engineering domains under `workspaces/`.

| Domain | Contains |
|---|---|
| [Core OS](workspaces/core-os/) | Five OS and owner-control workspaces |
| [Developer Tools](workspaces/developer-tools/) | Bug Repro Lab, Test Generator, Issue Radar |
| [Creator & Media](workspaces/creator-media/) | TRTT Video Studio |
| [Travel & Commerce](workspaces/travel-commerce/) | Travel Affiliate Catalog |
| [Games & Simulation](workspaces/games-simulation/) | TRTT World Racing |
| [SaaS MVP](workspaces/saas-mvp/) | AI Content Engine |

The lightweight [app shell](app-shell/) remains separate from product workspaces.

## Boundaries

- Shared runtime and orchestration stay in `engine/`.
- External service adapters stay in `integrations/`.
- Governance, resources and operations stay in their respective top-level folders.
- Each product keeps its own source, tests, migrations, licence notices and deployment configuration together.
- Root entrypoints and deployment configs are not moved unless every consumer is updated and verified.
