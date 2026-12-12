# T-7 — General and travel RSS evidence intake

Date: 2026-12-04
Repository: `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`
Branch: `feature/t1-fork-template-editorial-workflow-20261204`
Parent PR: https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/pull/285

## Changes
- Added `scripts/collect_news_feeds.py`, a standard-library RSS 2.0 and Atom metadata collector.
- Added `editorial/sources/feeds.json`, an intentionally empty owner-managed feed registry.
- Only feed records with `permission_status: owner_confirmed`, publisher name, HTTPS feed URL and HTTPS terms URL are fetched.
- Categories are limited to `general_news` and `travel_news`; maximum 10 feeds and 12 items per feed; response size capped at 2 MB; story URLs are deduplicated; existing owner evidence is preserved.
- RSS/Atom titles, summaries, story URLs and publication dates are stored as `rss_feed_metadata`, not fact-checked claims. Generator now displays category/publisher and explicitly distinguishes RSS metadata from verification.
- Daily workflow runs RSS collection before evidence validation/draft generation. Template CI and root OS-AI validation include the new collector and offline tests.
- Added tests for RSS/Atom parsing, date/link normalization, permission gate, deduplication and invalid feed URL/publisher handling.

## Editorial/legal boundaries
- The default feed registry is empty. Publicly accessible feeds are not automatically licensed for commercial reuse.
- No publisher feed is pre-enabled. Owner must confirm intended use rights before configuring a feed.
- The collector does not reproduce feed images or full article bodies, does not independently fact-check claims, and does not publish to Blogger.
- No RSS source permission or current-news accuracy is claimed.

## Governance
No main push, merge, Blogger publication, production deployment, external credential use or cross-repository access.
