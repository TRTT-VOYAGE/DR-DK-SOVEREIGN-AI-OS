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

This exporter does **not** call Blogger, make network requests, read credentials, know a real blog ID, create a Blogger post, or publish anything. The output's `live_blogger_status` is `NOT_TESTED`.

The existing TRTT Voyage repository has open PRs #8 and #9 with the same head commit but different base commits. Their single-writer/DRAFT-only publisher changes are not merged into `main` at the time of this contract. Do not create a second Blogger API writer or bypass that unresolved review. After the owner resolves those PRs, the canonical publisher may consume this request through a separately reviewed adapter, using Blogger `isDraft=true` and server-side read-back that confirms `status=DRAFT`.

A draft request is not publication authorization. Publishing, deployment, or changing production configuration remains a separate owner-approved operation.
