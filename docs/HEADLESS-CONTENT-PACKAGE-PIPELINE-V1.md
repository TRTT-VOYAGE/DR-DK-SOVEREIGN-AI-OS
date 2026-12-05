# DR-DK Headless Content Package Pipeline v1

**System:** DR-DK SOVEREIGN AI OS 👑💎  
**Scope:** Deterministic packaging of structured editorial briefs into evidence-mapped review drafts.  
**Status:** Source implementation submitted for PR review; CI result pending.

## Execution

1. Place a structured JSON brief in `content/briefs/`.
2. Run `python scripts/headless_content_package.py --all`.
3. The validator checks schema, identifiers, duplicate JSON keys, HTTPS source URLs, claim-to-source mapping and mandatory human review.
4. The builder emits `article.md`, `evidence-manifest.json` and `package-manifest.json` under `artifacts/headless-content/<content_id>/`.
5. GitHub Actions runs tests and uploads the draft package as a seven-day workflow artifact.

## Safety and integration boundary

This implementation is deterministic. It makes no network requests, does not call an AI model, does not write to Blogger, and cannot publish or deploy. A future model adapter may produce the structured brief, but model provenance and factual verification must be tested separately. Blogger API credentials and a reviewed draft-upload adapter are not configured or claimed here.

The `blogger_draft` destination is metadata for a future adapter; this version only creates a Markdown draft package. Human review remains mandatory. Existing package directories are never overwritten.

## Verification

Run `python -m unittest tests.test_headless_content_package -v`, then `python scripts/headless_content_package.py --all --output-root artifacts/headless-content`. CI results on the PR determine GitHub verification status.
