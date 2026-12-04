# T-6 — GitHub repository activity evidence intake

Date: 2026-12-04
Repository: `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`
Branch: `feature/t1-fork-template-editorial-workflow-20261204`
Parent PR: https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/pull/285

## Changes
- Added `scripts/collect_github_evidence.py` to read recent commit metadata from the current repository's GitHub REST API endpoint.
- Collector adds commit subject, exact commit URL, commit date, checked date and abbreviated SHA as a narrowly scoped factual record; duplicate commit URLs are skipped and existing owner-supplied evidence is preserved.
- Added a distinct `github_api_metadata` status. Drafts explicitly explain that API metadata proves the repository record exists, not the truth or importance of the commit message.
- Daily workflow runs the collector before the evidence-aware draft generator and commits both the daily draft and evidence manifest.
- Added offline tests for import/deduplication and preservation of existing owner evidence; updated template and root validation workflows.

## Limits
- This is repository-local GitHub activity intake only. It does not collect general news or travel news, inspect private/other repositories, infer project impact, or publish to Blogger.
- The collector needs the repository's Actions workflow to be enabled and a valid `GITHUB_TOKEN` permission context. The template source remains nested in OS-AI; it is not yet a standalone template repository.
- Commit subjects remain unverified claims; human editorial review and owner approval remain mandatory.

## Verification
- Root validation run 47415764250 completed SUCCESS: all 14 steps passed, including Python compilation, both regression suites, JavaScript syntax, required-file checks and seven-section draft generation.
- Trigger panel run 47415764258 completed SUCCESS for contract validation; execution steps were skipped by design for the pull-request event.
- PR #285 remains OPEN / NOT MERGED; compare 44 ahead / 3 behind main, no reviews recorded, branch protection NOT VERIFIED.

## Governance
No direct main push, merge, production deployment, Blogger publication, secret storage or private Vault/Godown access.
