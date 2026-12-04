# 2026-12-04 — Owner direction: SaaS capabilities into OS-AI

- **Project:** DR-TRTT-OPS-001
- **Owner direction:** The owner designated `DR-DK-SOVEREIGN-AI-OS` as repository 3 / central OS-AI destination. Selected useful capabilities from `DR-DK-SAAS-NEW` are to be independently implemented in OS-AI. Video Studio and Diamond King belong in the OS-AI system.
- **Reference warehouse:** `DR-DK-IDEAS-GODOWN` remains the private idea/reference store; it is not the public SaaS runtime.
- **Live inspection:** `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS` is public, default branch `main`, tree has 399 entries at inspection. `TRTT-VOYAGE/DR-DK-SAAS-NEW` is public, default branch `main`, tree has 46 entries at inspection.
- **Existing canonical OS-AI assets:** Diamond King memory/dashboard/agent components exist; Video Studio already exists under `products/trtt-video-studio/` with PRD, architecture, prototype, migrations and tests. Do not duplicate these foundations.
- **Source inventory:** DR-DK-SAAS-NEW catalogue describes 29 browser tools across business/finance, travel/aviation, developer/data, design/web, productivity/creative and security categories. Catalogue descriptions are not a security or production audit.
- **Architecture decision:** Preserve hub-and-spoke repository boundaries. DR-DK-SAAS-NEW remains independent; OS-AI receives only selected capabilities through new, reviewed implementations and documented interfaces. Do not blindly copy all source files or merge repositories.
- **Rights/security rule:** Review source provenance, dependencies, embedded third-party material, licenses and attribution before each implementation. Rebranding alone does not remove copyright obligations. Security-sensitive tools require threat-model and privacy review.
- **Plan:** `docs/SAAS-TO-OSAI-INTEGRATION-PLAN.md`
- **Branch:** `feature/saas-capabilities-integration-20261204`
- **Change scope:** planning and append-only memory record only. No product code migrated; no tests, browser/device QA, security audit, deployment or merge performed.
- **Status:** PR handoff for owner review; implementation remains NOT STARTED.
