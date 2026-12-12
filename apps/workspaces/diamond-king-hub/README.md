# DR-DK Diamond King Hub

A lightweight, responsive OS entry point for the DR-DK / TRTT Voyage ecosystem.

## Included

- Compact black-and-gold navigation with a mobile drawer.
- Large client-side search across the nine destination cards.
- English/Bangla language switch.
- Dark-first styling with reduced-motion and keyboard support.
- Data-driven product catalogue in `products.json`.
- Registry-to-catalogue validation: every public card URL must exist in the verified owned-properties registry; private destinations must remain unlinked.
- Explicit route/status labels; unknown production URLs are not guessed.
- Daily editorial desk for travel news, free tools, travel diary, GitHub news, Diamond King journal and Diamond Raja diary.

## Run locally

Serve the repository root with any static HTTP server, then open:

`/apps/diamond-king-hub/`

The page fetches `./products.json`; opening the HTML directly as a file may block that request in some browsers.

## Honest status

This is an OS-AI hub implementation and integration starting point, not proof that all nine SaaS products are deployed or connected. The current catalogue links only to verified repository URLs and the owner-supplied TRTT Voyage domain. Private Godown/Vault destinations remain unlinked; Video Studio and DK Shop need verified application URLs. Login, SSO, private Vault authentication, cross-app session sharing, search indexing and scheduled publishing are not implemented here.

The central owned-properties registry lives at `platform/navigation/owned-properties.registry.json`. The hub validation workflow checks public catalogue links against it; this is a local consistency gate, not proof of reciprocal links across all owned pages.

The 1,000-repository goal is an orchestration roadmap. A fork alone cannot grant access to other repositories. Each repository must be registered and authorized, and cross-repository actions must pass policy, approval, CI and audit checks.

## Ownership

Human owner and publisher: Abu Taher.  
AI collaborator: Diamond King ChatGPT-6.  
Governance: DR-DK SOVEREIGN AI OS 👑💎.
