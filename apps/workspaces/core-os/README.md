# Core OS Workspaces

| Workspace | Responsibility |
|---|---|
| [Diamond King Hub](diamond-king-hub/) | OS entry point and navigation |
| [DK Command Dashboard](dk-command-dashboard/) | Owner-facing command and status dashboard |
| [Kings Trigger Console](kings-trigger-console/) | Trigger intake and checkpoint UI |
| [Project Spawner](project-spawner/) | Project/workspace starter |
| [Sovereign Cloud Memory](sovereign-cloud-memory/) | Owner memory console |
| [DR-DK App Shell](app-shell/) | Shared OS landing shell |

Keep core OS control-plane interfaces here. Shared runtime logic belongs in `engine/`; provider adapters belong in `integrations/`.
