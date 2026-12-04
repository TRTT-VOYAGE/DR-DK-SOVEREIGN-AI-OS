# T-5 — Unified TRTT Platform, SaaS, Blog and Showroom Architecture

**Owner:** Abu Taher (DIAMOND RAJA)  
**AI collaborator:** Diamond King ChatGPT-6  
**Control plane:** DR-DK SOVEREIGN AI OS 👑💎  
**Date:** 2026-12-04  
**Status:** Source inventory and integration architecture recorded; product migration, production deployment and live publishing remain separate verified tasks.

## 1. Owner-directed target

DR-DK SOVEREIGN AI OS is the central governance, orchestration, product registry and release-evidence layer. The user-facing experience should feel like one coherent TRTT Voyage ecosystem, while each source repository keeps its own history, ownership, licence, deployment boundary and rollback path.

Target flow:

```text
FIRST-PARTY REPOSITORIES + FORK REGISTER + BLOG/THEME SOURCES
                              |
                              v
                   PRIVATE IDEAS GODOWN
           provenance • licence • immutable references
                              |
                              v
                    DR-DK SOVEREIGN AI OS
         classify • deduplicate • govern • build • test
                              |
               +--------------+---------------+
               |              |               |
               v              v               v
          PRODUCT APPS     EDITORIAL       SHARED UI
          Tools / SaaS     News / Blog     Menu / Search
               |              |               |
               +--------------+---------------+
                              |
                              v
                VERIFIED PUBLIC SHOWROOM
                              |
              GitHub source • Vercel app • Blogger
                  Cloudflare edge where verified
                              |
                              v
                GitLab recovery mirror (verified)
```

The unified experience is one design system and navigation contract, not one shared credential, one giant runtime, or a blind repository merge.

## 2. Source inventory — current evidence

### DR-DK-SAAS-NEW

The source repository currently contains:
- **29 standalone HTML tool pages** documented in `TOOLS-CATALOG.md`.
- **11 additional `saas_mvp/` HTML workspaces/prototypes**: AI Content Engine, Case Study Builder, Demo Proposal Builder, Lead Outreach Tracker, Offer Page Builder, Quote/Invoice Tool, Scope Checklist Builder, SEO Snippet Builder, Social Hook Studio, Sovereign AI-OS Dashboard and Travel Budget Planner.
- `index.html`, catalogue, validation scripts and repository governance.

The 29 catalogue entries span:
- Business/finance: invoice, margin/VAT, loan/EMI, IBAN/SWIFT.
- Travel/aviation: eSIM information, EU261 information, unit conversion, timezone.
- Developer/data: Base64/URL, CSV/JSON, diff, JSON, Markdown, regex, timestamps, UUID, PX/REM.
- Design/content: aspect ratio, box shadow, gradients, image conversion, QR, SEO/OpenGraph, UTM, text/slug.
- Productivity/creative: date duration, creative utility, focus timer.
- Security-related: crypto/password utility.

**Interpretation:** these are source pages and prototypes, not 40 independently verified commercial SaaS products. Authentication, billing, multi-user persistence, backend hosting, privacy, security, accessibility and production readiness must be assessed per product. Preserve the source repository intact.

### TRTT-VOYAGE-ALL-LIVE — blog, news and theme

The current repository tree contains **533 paths** across the blog/news content, theme XML, Blogger workflows, assets, APIs, tool pages and automation. It is the current source candidate for the TRTT Voyage publishing and theme workstream. Its contents should be indexed and governed by OS-AI; only selected, reviewed modules should be integrated into OS-AI. The original source remains intact.

The candidate Blogger master theme is `TRTT-Voyage-Generation-2-ULTIMATE.xml` in ALL-LIVE. The Godown source audit reports 20 unique widget IDs and the approved DR-DK palette in that inspected revision. It is **not yet a verified production Blogger theme**: production export, staging import, mobile/desktop rendering, Blogger compiler compatibility and rollback have not been verified.

### Private Ideas Godown — forked repositories

The current preservation register records **236 repositories: 10 non-fork and 226 fork candidates**. It records **10 existing fork content snapshots**; the other **216** remain source-linked in the register. The reported aggregate GitHub size of the 226 forks is approximately **98.25 GB**.

Therefore:
- Do not attempt to duplicate all 226 repositories into one GitHub repository.
- Keep all source forks unchanged.
- Preserve the exact source URL, upstream, default branch, commit SHA, tree, licence/NOTICE and size evidence per batch.
- Keep full snapshots only where storage, licence and provenance permit; otherwise keep a verified source pointer plus an extracted idea record.
- Move only deduplicated, rights-cleared ideas and approved specifications from Godown into OS-AI. Do not copy upstream code merely because a repository is a fork under the owner's account.

### Nine-repository first-party portfolio

The nine previously designated README targets are **not nine SaaS products**. They include governance, command/memory, learning documentation, founder identity, private vault and warehouse roles as well as product/source repositories. OS-AI must classify each by purpose; only product candidates should enter the SaaS factory. Never turn a private vault, identity profile or archive into a public commercial app by default.

## 3. OS-AI integration contract

1. OS-AI owns the canonical product registry, capability contracts, decision records, security gates and release evidence.
2. Keep Video Studio and Diamond King in their existing canonical OS-AI workspaces; extend them rather than creating duplicate copies.
3. For each accepted SaaS tool, create a dedicated product/app module with a documented interface, source provenance, tests and data-handling notes.
4. Preserve source files in DR-DK-SAAS-NEW; OS-AI integration is a governed implementation, not a destructive move.
5. Prioritize low-risk, offline/browser-first tools. Hold crypto/password handling and sensitive financial workflows until threat-model and security review.
6. Each product must have an explicit state: `IDEA`, `IN REVIEW`, `IN DEVELOPMENT`, `TESTED`, `PREVIEW`, `LIVE VERIFIED`, `PAUSED` or `BLOCKED`.
7. A catalogue entry, README, GitHub Pages build or preview URL is not proof of a production SaaS.

## 4. One menu and design system

Use an original, responsive, category-first navigation inspired only by the usability principle of a searchable media/library mega-menu. Do not copy another site's logo, assets, source code, exact layout or brand identity.

### Main navigation

- **Home**
- **Tools** — Business, Travel, Developer, Design, Productivity, Security
- **SaaS** — Business apps, Creator apps, Travel apps, AI workspaces
- **News** — Latest, Travel, Technology, Research, Explainers
- **Blog** — Guides, Destinations, Reviews, Tutorials
- **Studio** — Thinking Room, writing/research workspaces, Video Studio
- **About** — TRTT Voyage, editorial policy, contact

### Interaction rules

- Desktop: compact top bar with a keyboard-accessible mega-menu, grouped categories and a persistent search entry.
- Mobile: single tap-to-open drawer, large touch targets, visible close/back controls and no hover-only actions.
- Search: one search index over tools, SaaS, blog articles and news; show content type, title, short description and destination.
- Discovery: featured items, recently updated items and category landing pages; no fake ratings, counts or “live” badges.
- Performance: server-rendered/static navigation where possible, small critical CSS, deferred non-critical JavaScript, no blocking third-party menu scripts, responsive images and cacheable static assets.
- Accessibility: semantic landmarks, skip link, focus visibility, Escape-to-close, arrow/tab navigation, reduced-motion support and screen-reader labels.

### Shared implementation

OS-AI holds the canonical navigation schema and component contract. The same schema is adapted to:
- Vercel-hosted app/showroom shell.
- Blogger theme header/menu and search.
- GitHub repository/profile landing pages.
- Cloudflare-hosted static assets only after zone/project verification.

A shared visual language does not mean every platform can load the same JavaScript bundle unchanged. Blogger XML, static GitHub pages and Vercel applications have different runtime constraints; adapters must be tested separately.

## 5. Brand and authorship

- Public AI product identity: **Diamond King ChatGPT-6**.
- Human owner and founder: **Abu Taher / DIAMOND RAJA**.
- AI collaborator: **Diamond King ChatGPT-6**.
- Do not claim that the AI owns the GitHub account, domains, repositories, credentials, revenue, or legal entity.
- Remove the retired legacy dashboard label from active user-facing UI and filenames where safely migrated. Do not rewrite Git history or alter immutable imported snapshots just to erase historical provenance.

## 6. Blog, titles, labels and news

### Blog taxonomy

- Travel Guides
- Destinations
- Flight & Airport
- Visa & Border Information
- Travel Tools
- Technology & AI
- TRTT Product Updates
- Research & Explainers

Use one primary label and only a few genuinely relevant secondary labels per article. Keep URLs stable; do not rename published slugs without redirects and canonical review.

### Headline and article standard

- Titles: specific, useful, human-readable; no keyword stuffing or sensational claims.
- Opening: answer the reader's question first.
- Structure: summary, evidence, practical steps, limitations, sources, update date.
- SEO: one clear H1, descriptive meta title/description, canonical URL, valid Article/BlogPosting data, Open Graph, descriptive image alt text and internal links.
- Affiliate content: visible disclosure near the relevant recommendation; verify destination and marker; separate editorial advice from paid placement.

### News standard

- Primary sources first; corroborate material claims with a second credible source where practical.
- Distinguish event date, publication date and update date.
- Separate verified facts, allegations, analysis and opinion.
- Preserve source URLs and corrections; never invent quotes, numbers, availability or eyewitness detail.
- AI-generated drafts remain drafts until factual/editorial review and owner-authorized publishing.

## 7. Speed-first performance plan

1. Measure the actual production site before changing it: LCP, INP, CLS, TTFB, cache headers, mobile waterfall and third-party script cost.
2. Make navigation and first content render independent of large client bundles.
3. Defer search index and non-critical widgets until interaction.
4. Lazy-load below-the-fold media; reserve dimensions to prevent layout shift.
5. Minimize external fonts, analytics, ads and embedded scripts; use local/system font stacks where practical.
6. Cache immutable assets with versioned filenames; keep HTML freshness and canonical URLs correct.
7. Test on a real mobile connection and low-memory Android device; do not claim “fast” until measurements improve.

## 8. Cross-platform resilience — verified status baseline

- **GitHub:** primary reviewed source history and PR platform.
- **GitLab:** the private project `trttnews24bd-group/Cocvghuj-trtt-news-bot` is an older one-time import, not a verified current mirror. Its actual default `main` branch tip `95cff41c0ca8453c6e8519f6f59899d5b576edc5` (last commit 2026-11-20) does not match GitHub `main` `99e4dde11d81df09820a9c31313272e0e66772a1` (2026-12-04); commit parity is **FAIL / NOT IN SYNC**. Automatic synchronization and restore testing remain **NOT VERIFIED**.
- **Vercel:** current live provider readback shows the ALL-LIVE production deployment **READY** on `main`, commit `99e4dde11d81df09820a9c31313272e0e66772a1`, matching the current GitHub `main` SHA. Deployment URL: `https://cocvghuj-trtt-news-e7oc98rcs-trtt6.vercel.app`. The only attached production project domain returned by Vercel is `cocvghuj-trtt-news-bot.vercel.app`; `trttvoyage.com` is not attached to this Vercel project. PR #172 route consolidation is included in that production deployment.
- **Cloudflare:** account/zone/project connection and DNS/Pages/Workers/R2 state are **NOT VERIFIED** in this execution context.
- **Blogger:** current production theme export and staging import are **NOT VERIFIED**. No live theme replacement is implied.

Never place tokens in source, docs, commits, screenshots or logs. Keep each provider's credentials in its own approved secret store. A backup is real only after commit parity and a restore/read-back test.

## 9. Execution sequence

1. Finish source inventories and rights/security triage for the SaaS repository and Godown batches.
2. Complete one original shared navigation component and its platform adapters.
3. Select the first low-risk product cohort; implement and test in OS-AI modules without changing the source SaaS repo.
4. Index ALL-LIVE blog/news/theme assets; select one canonical theme and validate against a real staging blog.
5. Resolve Vercel function limits and verify production deployment.
6. Establish GitLab mirror commit parity and a restore test; verify Cloudflare connection before configuring any service.
7. Admit only tested products and verified public URLs to the showroom.
8. Keep production Blogger publishing, DNS, billing, secrets and deployment as separate high-impact operations requiring explicit authorization.

## 10. Current delivery status

- SaaS source inventory: **PASS — 29 catalogue pages and 11 additional MVP HTML workspaces identified from the repository tree/catalogue.**
- Full SaaS code migration into OS-AI: **NOT STARTED.**
- Per-tool security/privacy review: **NOT TESTED.**
- 226-fork byte-copy into Godown: **NOT COMPLETED; 10 snapshots plus 216 source pointers are recorded.**
- Blog/theme production integration: **NOT TESTED.**
- Unified menu component: **SPECIFIED; implementation and cross-platform adapters NOT TESTED.**
- Vercel production: **NOT VERIFIED / known ERROR in the Godown audit baseline; recheck current project before claiming live.**
- GitLab current mirror parity: **NOT VERIFIED.**
- Cloudflare: **NOT VERIFIED.**
- Production Blogger theme import: **NOT PERFORMED.**
