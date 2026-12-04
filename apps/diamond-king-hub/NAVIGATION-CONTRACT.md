# DR-DK Diamond King unified menu — T-1

**Owner:** Abu Taher — Owner & Publisher  
**AI collaborator:** Diamond King ChatGPT-6  
**Governance:** DR-DK SOVEREIGN AI OS 👑💎  
**Trigger record:** T-1 final prompt · total Tiger count 250

## Experience model

A fast, mobile-first, low-clutter navigation system based on a short top bar, prominent search and visual category discovery. This is an original DR-DK design; it does not copy another site's branding, assets or code.

## Top navigation

- Brand: 💎 DR-DK
- Home
- Blog
- News
- Video
- Godown
- Vault
- AI Chat
- Search
- Sign-in only when a real identity provider and route are configured

Keep the primary navigation flat. Do not add mega-menus or nested dropdowns. On small screens, use a compact drawer with large tap targets and the same information architecture.

## Search

Search is a first-class control in the hero area. It filters the registered SaaS/category cards immediately. Search results must only expose registered routes; unknown routes remain labelled as pending rather than linking to guessed URLs.

## Nine category cards

1. **SOVEREIGN AI OS** — the governance and orchestration parent.
2. **Command Center** — the owner-facing control room.
3. **Learning Journey** — learning, tutorials and project history.
4. **IDEAS GODOWN** — the private idea intake and curation workspace.
5. **Private Vault** — access-controlled storage; never expose private contents.
6. **Video Studio** — video creation workspace.
7. **NEWS BLOG** — editorial and publishing workspace.
8. **DK SHOP** — commerce workspace; route pending verification.
9. **VOYAGE** — TRTT Voyage travel discovery and publishing.

AI Chat is also available as a top-level shortcut. It is not counted as a tenth SaaS card.

## Cross-SaaS navigation

All product shells should consume one centrally governed product/navigation registry. A card may link only to a verified route. Private products require authentication and authorization; a menu link is not permission to access data. Each SaaS remains an independently deployable product with its own data boundary and health status.

## Localization and theme

- English and Bangla labels are supported by the UI translation dictionary.
- Use dark styling for the OS shell and support device-aware theme preferences.
- Provide accessible contrast, visible focus, semantic landmarks, keyboard navigation, Escape-to-close and reduced-motion support.

## Daily editorial pipeline

The requested daily editorial queue has six distinct draft types: travel news; a free-tool page/update; a public project diary; verified GitHub/project news; TRTT Voyage/product news; and a private personal diary entry.

The pipeline should create drafts and evidence records from GitHub sources. It must not fabricate news, claim unverified releases, expose private diary content, or publish externally without a separately configured and authorized publishing path. Affiliate links (Travelpayouts and Amazon) must be relevant, exact, disclosed and checked.

## Automation truth boundary

The 1,000-repository objective is a roadmap target. Forking one repository does not grant access to other repositories. Real coordination requires explicit registration, least-privilege app permissions, owner approval, per-repository checks, rate limits, audit records and rollback controls.

## Delivery stages

- PASS: this specification and initial OS web shell are included in the T-12 feature branch for review.
- NOT VERIFIED: GitHub About/Topics settings, external SSO, production routes, Blogger theme, Vercel/Cloudflare deployments and the other eight product shells.
- NOT IMPLEMENTED: live cross-repository one-click execution across 1,000 repositories.
- BLOCKED: private Vault, Godown contents and unverified product routes remain outside public navigation until access and destination checks are complete.
