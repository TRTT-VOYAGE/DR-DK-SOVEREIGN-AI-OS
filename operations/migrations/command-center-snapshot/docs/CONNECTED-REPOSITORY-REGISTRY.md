# TRTT Voyage — Connected Six-Repository Registry

- **Project:** DR-TRTT-OPS-001
- **Registry owner:** TRTT-VOYAGE
- **Registry home:** [Diamond King Command Center](https://github.com/TRTT-VOYAGE/trttvoyage-diamond-king-chatgpt-6)
- **Inspection date:** 2026-11-29
- **Purpose:** One navigation and operating index for the six repositories identified by the Owner as the core/pinned portfolio.
- **Important:** This registry links repositories; it does not merge their Git histories or copy their entire contents. Each repository remains the source of truth for its own files.

## Portfolio

| Repository | Role in the portfolio | Source of truth / operating note |
|---|---|---|
| [trttvoyage-diamond-king-chatgpt-6](https://github.com/TRTT-VOYAGE/trttvoyage-diamond-king-chatgpt-6) | **Central Command Center** — project charter, decisions, append-only memory, repository map and operating records | Canonical coordination and continuity hub |
| [Cocvghuj-trtt-news-bot](https://github.com/TRTT-VOYAGE/Cocvghuj-trtt-news-bot) | **TRTT Voyage website and publishing source** — site/PWA, content/page sources, theme assets, tools and draft workflow code | Inspect `AGENTS.md` before code changes; do not treat GitHub files as proof of live Blogger changes |
| [Diamond-King-trttmagic.html](https://github.com/TRTT-VOYAGE/Diamond-King-trttmagic.html) | **Legacy Command Center archive** | Historical reference only; canonical current memory is in the central Command Center. Preserve the archive |
| [trtt-muse-gift](https://github.com/TRTT-VOYAGE/trtt-muse-gift) | **Open AI learning / creative project** | Independent creative project; do not merge its content into the main website without a specific decision |
| [trttvoyage--muse-diary](https://github.com/TRTT-VOYAGE/trttvoyage--muse-diary) | **Muse Diary** — separate personal/creative project | Keep its scope and history separate |
| [trtt-rise-from-ashes-studio](https://github.com/TRTT-VOYAGE/trtt-rise-from-ashes-studio) | **Mobile-first writing studio** with a documented Blogger DRAFT workflow | Separate project; repository-scoped secrets are not shared automatically; current operational scope remains GitHub-only |

## Verified repository metadata

At inspection, all six repositories were returned by the connected GitHub account under `TRTT-VOYAGE`. Each reported:
- visibility: `public`
- default branch: `main`
- archived: `false`
- connector repository permissions: admin, maintain, push, pull and triage: `true`

This is repository metadata from the connected GitHub integration. It does **not** prove profile pin placement, branch-protection configuration, secret presence, or production/live deployment state.

## How Diamond King should use this registry

1. Start at the Central Command Center and read current project scope/memory.
2. Select the relevant repository from this map; do not assume all six are one codebase.
3. Before editing, inspect that repository's README, `AGENTS.md` (if present), default branch, recent commits, open PRs, tests and relevant source files.
4. Fetch current files from GitHub when needed. Do not rely on stale copied snapshots or assume model memory contains every file.
5. Keep changes in the correct repository on a dedicated `feature/*` branch; use focused PRs and read back changed files.
6. Preserve independent project boundaries, histories, data and secrets. Never copy credentials or private data into this public registry.
7. Update this registry only when repository purpose, ownership, or routing changes. Record operational work in the append-only memory log and command-center trace.

## Data retention and freshness

GitHub is the durable source of truth. This registry stores links, roles, routing guidance and inspection metadata—not complete repository contents. Diamond King can re-fetch current files and history through the connected GitHub integration during a future task. A fetched file is available in the active work context; it is not a guarantee of permanent model memory. The append-only memory log preserves decisions and work evidence, not a duplicate of every source file.

## Scope boundary

Current project operating scope is GitHub only. Do not run GitLab backup, Blogger import/publish, Telegram distribution, production deployment, DNS or account/security changes unless a separate applicable Owner trigger authorizes that operation.
