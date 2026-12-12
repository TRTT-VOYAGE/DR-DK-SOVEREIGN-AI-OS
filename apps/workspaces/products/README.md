# Product Workspaces

The product workspaces are grouped by business capability. Each product keeps its own source, documentation, tests, deployment files and provenance together.

| Group | Product | Source |
|---|---|---|
| Developer quality | Bug Repro Lab | [bug-repro-lab](bug-repro-lab/) |
| Developer quality | Test Generator | [test-generator](test-generator/) |
| Developer quality | TRTT Issue Radar | [trtt-issue-radar](trtt-issue-radar/) |
| Creator & media | TRTT Video Studio | [trtt-video-studio](trtt-video-studio/) |
| Travel & commerce | TRTT Travel Affiliate Catalog | [trtt-travel-affiliate-catalog](trtt-travel-affiliate-catalog/) |
| Games & simulation | TRTT World Racing | [trtt-world-racing](trtt-world-racing/) |

## Product boundaries

- Keep product-specific UI, server code, migrations, tests and docs inside that product's directory.
- Keep shared runtime and orchestration in `engine/`; provider-specific adapters in `integrations/`.
- Preserve upstream licence, copyright and provenance notices when importing or adapting code.
- A workspace may be a scaffold or staging copy. Do not infer deployment, ownership of upstream code, or production readiness from its presence here.
- Where a dedicated product repository is designated canonical, treat this directory as a governed workspace/staging copy until an owner-approved promotion says otherwise.
