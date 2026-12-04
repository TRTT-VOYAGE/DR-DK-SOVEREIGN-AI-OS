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

## Governance
No direct main push, merge, production deployment, Blogger publication, secret storage or private Vault/Godown access.
