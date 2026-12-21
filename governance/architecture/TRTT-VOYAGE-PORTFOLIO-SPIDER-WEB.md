# TRTT Voyage Portfolio Spider Web — Next Eight Nodes

## Purpose

Record the next eight public repository nodes added to the TRTT Voyage Spider Web. This is a curated navigation map, separate from the Business OS Git-submodule map in [TRTT-BUSINESS-OS-SUBMODULE-WEB.md](TRTT-BUSINESS-OS-SUBMODULE-WEB.md).

## Edge semantics

- **Curated portfolio link** means a repository is listed for navigation and discovery.
- It does not mean Git submodule, runtime integration, API connectivity, shared data flow, deployment, security approval, or production readiness.
- Fork-derived repositories retain their upstream provenance and are not represented as original TRTT-authored software.

## Nodes and identity PRs

| Node | Repository | Identity PR | Observed role / boundary |
|---|---|---|---|
| GitHub Studio | [TRTT-GitHub-Studio](https://github.com/TRTT-VOYAGE/TRTT-GitHub-Studio) | [#4](https://github.com/TRTT-VOYAGE/TRTT-GitHub-Studio/pull/4) | Portfolio navigation and six-hub README; links alone do not prove integration |
| Ideas Godown | [DK-IDEAS-GODOWN](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN) | [#92](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN/pull/92) | Ideas, research references, reusable patterns, repository snapshots; README says private warehouse, while GitHub metadata reports public visibility |
| Travel Blogging Resources | [awesome-travel-blogging](https://github.com/TRTT-VOYAGE/awesome-travel-blogging) | [#1](https://github.com/TRTT-VOYAGE/awesome-travel-blogging/pull/1) | Curated third-party resource list; no endorsement or authorship claim |
| Blogger Templates | [Premium-blogger-templates](https://github.com/TRTT-VOYAGE/Premium-blogger-templates) | [#1](https://github.com/TRTT-VOYAGE/Premium-blogger-templates/pull/1) | Blogger template collection; provenance, redistribution rights, security, and compatibility not independently verified |
| Casper Startup Next Door | [casper-startup-next-door](https://github.com/TRTT-VOYAGE/casper-startup-next-door) | [#1](https://github.com/TRTT-VOYAGE/casper-startup-next-door/pull/1) | README identifies a fork of the Ghost Casper theme; upstream attribution retained |
| Docker Ghost Template | [docker-ghost-template](https://github.com/TRTT-VOYAGE/docker-ghost-template) | [#1](https://github.com/TRTT-VOYAGE/docker-ghost-template/pull/1) | Legacy Ghost/NGINX/MySQL template; README lists old component versions; not deployment-ready |
| Casper GAH | [casper-gah](https://github.com/TRTT-VOYAGE/casper-gah) | [#1](https://github.com/TRTT-VOYAGE/casper-gah/pull/1) | README identifies a downstream fork of casper-startup-next-door |
| Ghost Downloader | [Ghost-Downloader-3](https://github.com/TRTT-VOYAGE/Ghost-Downloader-3) | [#1](https://github.com/TRTT-VOYAGE/Ghost-Downloader-3/pull/1) | GitHub metadata identifies fork of XiaoYouChR/Ghost-Downloader-3; GPL-3.0; no security audit or execution implied |

## Navigation graph

```mermaid
flowchart TD
  CORE[TRTT-LOOP-BOSS-CORE]
  CORE -->|curated portfolio map| STUDIO[TRTT-GitHub-Studio]
  CORE -->|curated portfolio link| GODOWN[DK-IDEAS-GODOWN]
  CORE -->|curated portfolio link| TRAVEL[awesome-travel-blogging]
  CORE -->|curated portfolio link| BLOGGER[Premium-blogger-templates]
  CORE -->|curated portfolio link| CASPER[casper-startup-next-door]
  CORE -->|curated portfolio link| DOCKER[docker-ghost-template]
  CORE -->|curated portfolio link| GAH[casper-gah]
  CORE -->|curated portfolio link| GHOST[Ghost-Downloader-3]
```

## Current PR snapshot

All eight identity PRs were re-read after creation and returned **OPEN**, **UNMERGED**, **MERGEABLE**, with one changed documentation file each. This is a metadata snapshot, not review approval or CI/test evidence.

## Safety and evidence boundaries

- All eight changes are documentation-only.
- No tests or workflows were manually run.
- No runtime, deployment, secrets, credentials, or repository visibility settings were changed.
- The Docker Ghost template is historical and must not be treated as production-ready.
- Fork-derived projects preserve upstream attribution; no ownership, endorsement, or original-authorship claims are made.
- The Ideas Godown README describes a private warehouse, but GitHub metadata reports the repository as public; this discrepancy is recorded, not silently resolved.

## Ownership

**Human Owner:** ABU TAHER  
**Assistant:** DIAMOND KING ASSISTANT

Truth first. Navigation edges are not runtime proof.
