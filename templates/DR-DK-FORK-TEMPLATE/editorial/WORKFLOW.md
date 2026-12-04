# DR-DK OS Workflow

## Daily output
Create one reviewable daily Markdown draft containing six editorial streams plus one separate free-tool brief:

1. Curated general news.
2. Travel news.
3. GitHub news.
4. Travel diary.
5. Diamond King AI/build journal.
6. Diamond Raja owner diary.
7. One daily free-tool brief (separate from the six editorial streams).

## Evidence intake contract
The optional `editorial/evidence/daily.json` manifest accepts an `items` array. Each record requires:
- `title`, `source_url` (absolute HTTPS), and `source_type`.
- `published_at` and `checked_at` in ISO `YYYY-MM-DD` format.
- One or more plain-language `claims`.
- `verification_status`: `primary_source_checked`, `two_source_correlated`, `owner_supplied`, `github_api_metadata`, or `rss_feed_metadata`.
- `corroborating_urls` is optional, but required when status is `two_source_correlated`.

The generator validates structure, HTTPS URLs and dates. The RSS collector can fetch configured RSS/Atom feeds only when the owner has confirmed the feed terms permit the intended use. It records feed metadata; it does **not** prove that a source is authentic or independently verify claims. The submitter's verification label is metadata, not proof. Every item remains WAITING FOR OWNER until an editor reviews it.

If no evidence records are supplied, the draft explicitly says **NO VERIFIED EVIDENCE PROVIDED** and remains a blank queue, not a news report. Invalid evidence fails generation rather than being silently accepted.

## RSS feed registry
- Configure feeds in `editorial/sources/feeds.json` with publisher, category (`general_news` or `travel_news`), HTTPS feed URL, HTTPS terms URL and `permission_status: owner_confirmed`.
- The default registry is intentionally empty. Publicly reachable RSS does not automatically grant commercial reuse rights.
- The collector reads at most 10 feeds and 12 items per feed, deduplicates by story URL and preserves existing owner evidence.
- Feed title/summary are source metadata only; do not republish full feed text or images without appropriate rights.

## RSS feed registry
- Configure feeds in `editorial/sources/feeds.json` with publisher, category (`general_news` or `travel_news`), HTTPS feed URL, HTTPS terms URL and `permission_status: owner_confirmed`.
- The default registry is intentionally empty. Publicly reachable RSS does not automatically grant commercial reuse rights.
- The collector reads at most 10 feeds and 12 items per feed, deduplicates by story URL and preserves existing owner evidence.
- Feed title/summary are source metadata only; do not republish full feed text or images without appropriate rights.

## Source and editorial rules
- Prefer primary sources: airlines, airports, government/border authorities, regulators, official company announcements and original research.
- GitHub build claims must link to real commits, pull requests, workflow runs or releases.
- Record source publication/update date and the date the submitter checked it.
- Use two-source corroboration for consequential claims when a primary source is unavailable.
- Diary entries must be owner-supplied or explicitly labelled fictional/AI-assisted; never invent personal experiences.
- Tool claims must be tested. State limitations and privacy implications.
- Affiliate links: only contextually relevant owner-supplied Travelpayouts/Amazon destinations; preserve tracking parameters and disclose affiliate relationships.

## Review and Blogger publishing
GitHub is the draft and evidence source of truth. A human opens sources, verifies claims, edits and approves the draft; an authorized publisher then performs Blogger publication and records the public URL. No Blogger credentials or publication token are included in this template.

## Automation boundary
The scheduled workflow collects metadata from owner-authorized RSS/Atom feeds configured in the feed registry, validates evidence metadata, runs regression tests and creates Markdown drafts. It does not independently fact-check claims, run an AI model, publish to Blogger, deploy SaaS or access other repositories.
