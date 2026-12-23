# Governance

Policies, contracts, inventories, registries, schemas and repository documentation live here.

## Layout

- [config/](config/) — governance and policy configuration.
- [contracts/](contracts/) — machine-readable operating and integration contracts.
- [docs/](docs/) — governance documentation, handbooks and proposals.
- [DR-DK Repository Layout & KING-NPU Architecture](docs/DR-DK-REPOSITORY-LAYOUT-AND-KING-NPU-ARCHITECTURE.md) — canonical folder placement, public/private boundary and future fleet-automation contract.
- [Repository layout manifest](config/repository-layout.manifest.json) and [schema](schemas/repository-layout.schema.json) — machine-readable directory responsibilities.
- [Owner-Governed Six-Step GitOps Execution](docs/OWNER-GOVERNED-SIX-STEP-GITOPS-EXECUTION.md) — maps the Owner's six stages to the existing DR-DK GitOps lifecycle and mandatory review/authorization gates.
- [DIAMOND KING ENGINE — Portfolio Mother PR Operating Contract](docs/DIAMOND-KING-ENGINE-PORTFOLIO-MOTHER-PR-OPERATING-CONTRACT.md) — defines one canonical Mother PR per eligible repository, evidence-backed child lineage, and integration by contracts/references rather than copying entire repositories.
- [Mother PR record schema](schemas/mother-pr-record.schema.json) — machine-readable repository, Mother PR, dependency and evidence record.
- [inventory/](inventory/) — repository and capability inventories.
- [navigation/](navigation/) and [platform/](platform/) — navigation and platform metadata.
- [proposals/](proposals/) — proposed changes awaiting validation or approval.
- [registry/](registry/) and [schemas/](schemas/) — registries and validation schemas.
- [repository-docs/](repository-docs/) — repository policy documents.

## Placement rule

Governance records describe policy and evidence; they do not by themselves prove that an app, integration or service is live.
