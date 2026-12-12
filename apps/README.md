# Applications

This folder contains the user-facing application surfaces and product workspaces.

## Layout

- [app-shell/](app-shell/) — shared application shell.
- [workspaces/](workspaces/) — individual product and control-room applications, including the Diamond King Hub, command dashboard, Kings Trigger Console, SaaS MVP and product workspaces.

## Placement rule

Put new user-facing applications under `workspaces/` (or an existing product-specific workspace). Keep an app's source, tests, assets and local documentation together. Do not move root entrypoints until imports, deployment paths and CI references have been migrated and verified.
