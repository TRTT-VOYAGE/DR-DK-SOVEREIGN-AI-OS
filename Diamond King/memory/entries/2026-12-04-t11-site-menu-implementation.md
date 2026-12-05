# T-11 follow-up — Five-link site menu implementation
Date: 2026-12-04

## Repository and PR
- Repository: TRTT-VOYAGE/TRTT-VOYAGE-ALL-LIVE
- Branch: feature/t11-five-item-flat-site-menu-20261204
- PR #173: https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-ALL-LIVE/pull/173
- Current PR state at record time: open; mergeable=true; not merged.
- Latest head: 843e73644834196886e6298ab539f8229fe24076

## Changes
- Reduced global navigation on index.html, travel-guide.html, about.html and contact.html to five flat links: Home, Explore, Tools, News, About.
- Added the Explore anchor to the homepage section.
- Reduced blog-control.json from ten menu entries to the same five destinations.
- Expanded the menu script's exact HTTPS origin allowlist to include the known TRTT Voyage website origins and the existing Vercel tools host; arbitrary domains, unsafe schemes and credentials remain rejected.
- Updated tests/test-trtt-blog-menu.js to assert five links and the new destinations.
- Corrected article-validation-tests.yml: it was labeled disabled but still had push/PR triggers and duplicate top-level jobs keys. It now has only workflow_dispatch and a disabled notice.

## Verification
- PASS: JSON configuration parsed.
- PASS: branch read-back confirmed five links in the Blogger config and all four HTML navigation bars.
- PASS: test expectation updated to five links.
- PASS: branch comparison showed 8 commits ahead and 0 behind main.
- NOT TESTED: npm test, npm run build, JS syntax checks and live Blogger rendering.
- NOT VERIFIED: the latest commit was associated with a failure for the manual-only TRTT News Draft workflow; the connector returned no job details. The cause is unknown.
- The active TRTT 24/7 Development Pipeline succeeded on an earlier commit in this branch; this does not certify the full npm test/build suite.

## Safety
- Read AGENTS.md and .github/copilot-instructions.md before editing.
- No Blogger publish, Vercel deploy, environment changes, DNS changes, secret changes or content-generation scripts were run.
- No production deployment is claimed.
- Do not merge while the failed workflow result and applicable repository protections/checks remain unresolved.
