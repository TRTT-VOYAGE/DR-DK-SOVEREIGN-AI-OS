# SaaS Capability Integration Plan — DR-DK SOVEREIGN AI OS

**Project:** DR-TRTT-OPS-001  
**Destination / system of record:** `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`  
**Candidate source:** `TRTT-VOYAGE/DR-DK-SAAS-NEW`  
**Reference warehouse:** `TRTT-VOYAGE/DK-IDEAS-GODOWN` (Private)  
**Owner direction:** 2026-12-04  
**Status:** PLAN RECORDED — implementation not yet completed by this change

## 1. Owner-directed topology

The owner has designated the following roles:

1. **DR-DK-IDEAS-GODOWN** — private research/reference warehouse for ideas, design studies and fork-origin material. It is not a public product runtime.
2. **DR-DK-SAAS-NEW** — independent SaaS product/source repository and a source of candidate capabilities.
3. **DR-DK-SOVEREIGN-AI-OS** — central governed AI control plane and home for selected OS-level capabilities, specialized engines and product workspaces.

The OS-AI repository remains the canonical control plane. Its existing hub-and-spoke architecture is preserved: independent repositories keep their own history, purpose, deployment boundary and source of truth. This direction does not authorize a blind monorepo migration, deletion, repository rename, or source-repository merge.

## 2. Existing OS-AI foundations found during inspection

The destination already contains substantial work in these areas:

- **Diamond King:** identity, append-only memory, command/dashboard assets, agent bridge and governance-related components.
- **Video Studio:** `products/trtt-video-studio/`, product README, PRD, architecture/implementation documentation, prototype modules, migrations and focused tests.
- **Governance/control plane:** repository integration architecture, governance contracts, registry, workflow and capability documentation.

Therefore, Video Studio and Diamond King are existing canonical OS-AI workspaces. Do not copy duplicate versions from another repository. Extend their existing implementations only through scoped, reviewed changes.

### Video Studio evidence boundary

The current Video Studio repository contains a substantial browser-editor and deterministic MP4 prototype. Its documentation explicitly leaves real-browser export, real-media playback, measured A/V sync, codec/device compatibility and Android/iOS QA as NOT TESTED until those checks are performed. Keep those limitations visible; do not describe the prototype as production-ready.

## 3. Candidate capability inventory from DR-DK-SAAS-NEW

The source repository's README/catalogue describes 29 standalone browser tools in these groups:

- **Business and finance:** invoice/quote/receipt, margin/markup/VAT, loan/EMI, IBAN/SWIFT checks.
- **Travel and aviation:** eSIM information, EU261 information, aviation unit conversion, timezone utility.
- **Developer/data:** Base64/URL encoding, CSV/JSON conversion, diff, JSON formatting, Markdown/README authoring, regex, timestamps, UUID generation, PX/REM conversion.
- **Design/web/content:** aspect ratio, box shadow, gradients/palettes, image conversion, QR generation, SEO/OpenGraph, UTM links, text/case/slug utilities.
- **Productivity/creative:** date duration, creative identity utility, focus timer.
- **Security-related:** crypto/password utility.

This is an inventory of described source pages, not an independent security, legal, correctness or production audit.

## 4. Integration rules

Each candidate must pass these gates before it is implemented inside OS-AI:

1. **Purpose fit:** explain why the capability belongs in the OS product/engine layer rather than remaining in the independent SaaS repository.
2. **Source review:** inspect the exact source file, its commit history where relevant, embedded assets, dependency imports, and any third-party origin.
3. **Rights review:** record first-party ownership evidence where available; identify third-party code/assets and their license/attribution obligations. A changed name, color, layout or wording does not by itself remove copyright obligations.
4. **Independent implementation:** use the source as a requirements/behavior reference. Create new architecture, code, UI, copy and visual identity; do not disguise or mechanically rename copied protected expression.
5. **Security/privacy:** inspect browser storage, network requests, uploads, sensitive input handling, cryptography and external services. Do not claim “zero tracking”, “secure” or “private” without evidence.
6. **Tests:** define deterministic unit/interaction tests and relevant browser/device checks. Mark unrun checks NOT TESTED.
7. **Integration boundary:** place accepted capabilities under a clear `apps/` or `products/` module with a documented API/interface. Do not duplicate existing OS foundations.
8. **Delivery:** use a feature branch and PR; no direct main write, automatic merge, production deployment, billing activation or external publication.

## 5. Proposed capability placement

| Capability family | Candidate OS-AI placement | Initial decision |
|---|---|---|
| Invoice / quote / business calculations | `products/business-toolkit/` | Candidate; assess as one coherent business module |
| Developer and data converters | `apps/utility-workbench/` | Candidate; prioritize small offline-safe tools |
| Design/web generators | `apps/creative-workbench/` | Candidate; review image handling and generated output |
| Travel/aviation utilities | Separate travel capability package | Candidate; keep regulatory/compensation disclaimers |
| Productivity/date/focus utilities | Shared productivity package | Candidate; avoid duplicate generic timers |
| Security/crypto/password utility | Separate security-reviewed package | Blocked pending threat model and specialist review |
| Video Studio | Existing `products/trtt-video-studio/` | Already present; extend existing canonical workspace |
| Diamond King / OS governance | Existing `Diamond King/`, `core/`, `agent-bridge/`, `registry/` | Already present; do not duplicate |

These are proposed destinations, not files already created or deployed.

## 6. Phased execution

- **Phase A — inventory:** map every source page, dependencies, storage/network behavior, assets, license/provenance and overlap with OS-AI.
- **Phase B — prioritization:** select a small first cohort by user value, low risk, offline capability and low duplication.
- **Phase C — fresh implementation:** build each accepted capability with OS-AI conventions and a distinct design system.
- **Phase D — verification:** add tests, security/privacy checks, accessibility checks and read-back evidence.
- **Phase E — PR handoff:** submit a focused PR for owner review. Keep the source SaaS repository intact.

No candidate is considered integrated until its files, tests, provenance record and PR status are verified.

## 7. Explicit non-goals

- No blind copying of all 29 HTML files.
- No duplicate Video Studio or Diamond King implementation.
- No automatic repository transfer, deletion, rename, archive or merge.
- No removal of third-party attribution or license notices.
- No claim of production readiness without runtime and device evidence.
- No production deployment or PR merge without the required owner approval.

## 8. Current status

- Destination and source repository trees inspected.
- Existing Video Studio and Diamond King foundations confirmed in OS-AI.
- Source catalogue summarized into capability families.
- **Code migration:** NOT STARTED by this plan-only change.
- **Tests/security/device QA:** NOT RUN by this plan-only change.
- **PR merge/deployment:** NOT AUTHORIZED.
