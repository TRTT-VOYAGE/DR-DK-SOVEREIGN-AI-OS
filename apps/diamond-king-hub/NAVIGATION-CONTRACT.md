# Diamond King ChatGPT-6 — Unified Hub Navigation Contract

**Human Owner / Publisher:** Abu Taher / DIAMOND RAJA  
**AI collaborator:** Diamond King ChatGPT-6  
**Governance:** DR-DK SOVEREIGN AI OS 👑💎

## Experience goal

A simple, search-first, mobile-first gateway across the TRTT Voyage ecosystem. Use the information architecture principles of short navigation, prominent search and visual category cards; do not copy another site's branding, assets or content.

## OS hub navigation

The hub currently presents Home, Blog, News, Video, Godown, Vault and AI Chat as direct destinations/anchors, plus a separate search action, language switch and Login status action. Blog and News lead to the editorial desk; product anchors lead to the nine-card catalogue. The header search control focuses the large hero search field.

## Nine destination cards

1. **SOVEREIGN AI OS** — governance and orchestration.
2. **Command Center** — operational control room.
3. **Learning Journey** — learning and documentation.
4. **IDEAS GODOWN** — private idea/fork-provenance workspace.
5. **Private Vault** — reserved for encrypted private storage.
6. **Video Studio** — creator workspace.
7. **News Blog** — editorial publishing.
8. **DK Shop** — marketplace.
9. **TRTT Voyage** — travel discovery and guides.

Cards must show an honest status. Link only to a verified public repository or owner-confirmed destination. Do not expose private repository routes or guess missing product URLs.

## Shared SaaS navigation

All product shells should reuse the same catalogue and navigation labels where practical. Cross-product links do not imply shared login, shared sessions or data access. SSO requires a separately implemented identity provider, redirect allowlist, tenant boundaries, secure session handling and audit logging.

## Search and language

- Search filters the catalogue locally and must remain keyboard accessible.
- English and Bangla are supported in the OS hub.
- Search indexing across live SaaS products requires a separate, permission-aware search service; the local catalogue filter is not that service.

## Visual and responsive rules

- Black/dark background, gold primary accents, Diamond King palette.
- Compact header, large central search, nine visual category cards.
- Mobile drawer uses flat links only; Escape closes it; visible focus and reduced-motion support are required.
- Dark-first rendering; respect reduced-motion preferences.
- No third-party menu scripts or tracking dependencies.

## Editorial desk

The hub reserves six daily content streams: travel news, free tools, travel diary, GitHub news, Diamond King AI build journal and Diamond Raja owner diary. GitHub is the source of truth for build facts. AI-generated notes and owner-authored diary entries must be labelled separately. Draft, fact-check and owner approval precede public publishing.

## Automation truth and safety

The 1,000-repository coordination goal is a roadmap, not a live one-click capability. A fork alone grants no permission to other repositories. Every target must be registered, authorized and governed by least privilege, policy checks, CI, approval gates and append-only audit evidence.

Private Vault data, credentials and secrets must never be embedded in the hub or public catalogue. Login, SSO, encrypted Vault access, scheduled publishing and cross-app session sharing are not implemented by this static hub.

## Platform adapters and status

Vercel, Blogger, GitHub Pages and Cloudflare adapters must be tested separately. The existence of this hub is not proof of production deployment or theme publication. Production changes require explicit deployment authorization and independent verification.
