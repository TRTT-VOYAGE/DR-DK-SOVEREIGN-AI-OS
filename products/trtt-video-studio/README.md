# TRTT Video Studio — DR-DK Product Workspace

**Product:** TRTT Video Studio  
**Parent workspace:** `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/products/trtt-video-studio/`  
**Target:** Bangladesh-first, global-ready  
**Scope:** Browser video editor + AI video generation  
**Status:** Foundation workspace; not a deployed SaaS

## Decision record

- Market: all customer segments, with Bangladesh as first launch market.
- Product: editor and AI generator.
- Investment: high-budget phased product; no spend or vendor account is authorized by this label.
- Repository strategy: build and validate inside DR-DK first. Create a dedicated product repository only after the workspace reaches a reviewed promotion gate.
- Public launch: not authorized.

## Workspace contents

- `../../docs/TRTT-VIDEO-STUDIO-PRD.md` — product requirements and staged releases.
- `../../docs/TRTT-VIDEO-STUDIO-ARCHITECTURE.md` — proposed modular architecture and security boundaries.
- `prototype/` — local-only multi-clip timeline and subtitle editor proof of concept.
- `tests/` — deterministic tests for the prototype.

## Product principles

1. One product, two engines: timeline editing and AI creation.
2. Bangla and English are first-class content languages.
3. Start with a dependable edit → preview → subtitle → export workflow.
4. AI generation is provider-agnostic, cost-metered and consent-based.
5. Private media, tenant isolation and secure background workers are mandatory before accounts/cloud features.
6. No fake live AI, payment, cloud rendering or production status.
7. Build on a feature branch; test and read back; submit a PR for owner review.

## Run the prototype

Open `prototype/index.html` in a modern browser. It runs locally and does not upload media. Import multiple local media files, add video clips to the timeline, set source in/out points, reorder clips, assign Video A/B tracks, preview the ordered Video A sequence, edit Bangla/English caption cues, export SRT, and save/load version-1 project JSON. Project JSON stores edit decisions and source filenames only; re-import media after loading. Video B is a placement lane only and is not composited in preview. The prototype can now render a **silent local WebM** from ordered Video A clips with timed captions using Canvas capture and the browser MediaRecorder API. Rendering runs in real time and depends on browser codec support. It does **not** create MP4, mix audio, transcribe speech, call an AI model, save media to cloud or create accounts.

## Promotion gate

A separate `TRTT-VOYAGE/TRTT-VIDEO-STUDIO` repository may be created after:
- MVP scope and architecture are reviewed;
- the prototype and automated checks pass;
- license/provider choices and cost model are documented;
- product source is separated cleanly from DR-DK internal governance and memory;
- owner approves the repository promotion.

## Current status

Foundation specification and local timeline + silent WebM rendering prototype are under development. Manual browser/device codec QA remains pending. Market research, customer validation, full timeline editing, cloud rendering, AI generation, billing, security audit and deployment are not yet complete.
