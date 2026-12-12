# Blogger draft handoff contract v1

## Purpose

This is the boundary between the DR-DK headless content package builder and the TRTT Voyage Blogger workflow. It creates a portable, validated request for a future single Blogger draft adapter.

## Execution

```bash
python scripts/headless_content_package.py --brief content/briefs/pipeline-proof-sample.json --output-root artifacts/headless-content
python scripts/export_blogger_draft_handoff.py --package-dir artifacts/headless-content/pipeline-proof-sample --output-root artifacts/blogger-handoff
```

The exporter writes:

- `blogger-draft-request.json`: title, Markdown content, labels, a non-secret blog alias, evidence and mandatory `isDraft=true` intent.
- `handoff-manifest.json`: handoff status and request checksum.

## Fail-closed validation

Before exporting, it verifies the package and evidence schema, matching content IDs, draft-only status, mandatory human review, zero source network requests, no prior publication, title/heading consistency, and SHA-256 plus byte-length integrity for both package files. Existing handoff output is never overwritten. Duplicate JSON keys are rejected.

## Explicit boundary

This OS-AI exporter does **not** call Blogger, make network requests, read credentials, know a real blog ID, create a Blogger post, or publish anything. The output's `live_blogger_status` is `NOT_TESTED`.

### Existing TRTT Voyage Blogger code inspected on main

The live-verified `TRTT-VOYAGE/TRTT-VOYAGE-ALL-LIVE` main branch already contains two separate draft-capable execution paths:

1. **Daily single-route engine:** `trtt_787950_master.py`, called by `.github/workflows/trtt-787950-bot.yml`. It obtains Blogger OAuth configuration from four GitHub Actions secrets, inserts with `isDraft=True`, and reads the saved post back to require `status=DRAFT` before recording the daily history entry.
2. **Central opted-in HTML intake:** `scripts/ingest_trtt_public_repo_drafts.py`, called by `.github/workflows/trtt-central-draft-ingest.yml`. It scans an allowlist for explicit draft markers or pinned legacy blob SHAs, then calls `scripts/create_blogger_html_draft.py`; that bridge also inserts with `isDraft=True` and reads back the Blogger resource to require `status=DRAFT`.

The repository also contains mocked tests for these paths. The daily engine test uses a fake Blogger service and synthetic credentials; it is not a live-service test. In the latest 100 Actions run records retrieved for ALL-LIVE, no run for either of these two workflow paths was returned. This does not prove that the workflows have never run; it means current live execution was not established by this audit. The legacy `trtt-news-draft.yml`, `blogger-direct-publish.yml`, and `auto-blog.yml` files inspected on main are disabled notices.

### Governance decision still required

There are **two separate draft-capable Blogger paths** in ALL-LIVE main. Before enabling or relying on either as the unified OS-AI writer, the Owner should designate the canonical workflow and confirm the intended source/target blog boundaries. Do not add a third Blogger writer or assume that shared secret names imply one tested connection. No real Blogger request, draft creation, read-back, publication, or deployment was performed in this audit.

A draft request is not publication authorization. Publishing, deployment, or changing production configuration remains a separate owner-approved operation.
