# Diamond King ChatGPT-6 — Unified Navigation Contract

**Canonical owner:** Abu Taher / DIAMOND RAJA  
**AI collaborator:** Diamond King ChatGPT-6  
**Design source:** DR-DK SOVEREIGN AI OS 👑💎

## Purpose
One consistent navigation experience across the TRTT Voyage blog, showroom, SaaS pages and repository landing pages. This file defines the contract; each platform adapter must be separately tested.

## Navigation schema
- Home
- Tools
  - Business & Finance
  - Travel & Aviation
  - Developer & Data
  - Design & Content
  - Productivity
  - Security (review-gated)
- SaaS
  - Business Workspace
  - Creator Workspace
  - Travel Workspace
  - AI Workspace
- News
  - Latest
  - Travel
  - Technology & AI
  - Research & Explainers
- Blog
  - Travel Guides
  - Destinations
  - Flight & Airport
  - Visa & Border Information
  - Tutorials
- Studio
  - Thinking Room
  - Writing & Research
  - Video Studio
- About
  - TRTT Voyage
  - Editorial Policy
  - Contact

## Responsive behavior
- Desktop: top-level navigation with accessible mega-menu panels, category groupings and global search.
- Mobile: slide-in drawer with tap-only expansion, back/close controls, large targets and focus management.
- Search: unified search endpoint/index; filter by content type and show honest availability state.
- Navigation must work without third-party scripts and must not block first content paint.

## Accessibility requirements
Semantic `nav` landmarks; skip link; `aria-expanded` and `aria-controls`; keyboard operation; Escape-to-close; visible focus; reduced motion; readable contrast; screen-reader labels.

## Performance requirements
Critical CSS inline or preloaded; defer menu/search JavaScript; avoid layout shift; lazy-load non-critical images; cache versioned assets; no autoplay; no heavy external font or icon dependency.

## Platform adapters
1. Vercel: shared app-shell component and server/static route list.
2. Blogger: XML-compatible markup/CSS adapter; preserve widget IDs and Blogger data tags.
3. GitHub: README/profile and Pages landing-page links; no assumption that repository README is a dynamic app.
4. Cloudflare: static asset distribution only after zone and deployment configuration are verified.

## Brand and authorship
Visible product identity: **Diamond King ChatGPT-6**. Human owner/founder: **Abu Taher / DIAMOND RAJA**. Never label the AI as legal owner or repository owner.

## Status
Specification only. No platform adapter, production route, Blogger theme import, Cloudflare configuration or Vercel deployment is claimed by this document.
