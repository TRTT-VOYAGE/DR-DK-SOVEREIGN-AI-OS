# 2026-12-05 — Blogger draft handoff contract

- Inspected live main and open PR state for TRTT-VOYAGE-ALL-LIVE before integration work. Main `scripts/publish_news.py` is a 426-byte compatibility shim delegating to `trtt_787950_master.py`; that main engine is a daily queue publisher. Existing open PRs #8 and #9 share head SHA `a5d8cc130eb9f2b114fb5d1fd7d7b5ac62d76fcc` and identical diff content but have different base SHAs. PR #8 is explicitly draft-only/single-writer; neither PR is merged. Creating a second Blogger API writer or bypassing the open review would be unsafe.
- Confirmed PR #333 was merged at 2026-12-05T11:08:41Z as merge commit `c1e935760c7030ef74a96b712387a4b4a62da682`. Earlier status saying PR #333 remained open is stale.
- Added a deterministic exporter that validates DR-DK content package checksums, draft status, mandatory human review, title/heading agreement and evidence manifest before emitting a portable `blogger-draft-request.json`.
- Export request is explicitly `isDraft=true`; it contains no blog ID or secrets and reports `live_blogger_status=NOT_TESTED`. The exporter performs no network requests and cannot create or publish Blogger posts.
- Added eight unit tests, a PR-only GitHub Actions workflow and documentation. No Blogger API call, publication, deployment, or production setting change was performed.
- Nine-repository readiness remains 29.4%; no increase claimed because cross-repository runtime and live Blogger integration remain unproven.
- Branch: `feature/blogger-draft-handoff-contract-20261205`; owner review required.
