# Headless Content Draft PR Handoff

**System:** DR-DK SOVEREIGN AI OS 👑💎  
**Workflow:** `.github/workflows/headless-content-review-pr.yml`  
**Status:** Implemented as a manual, review-only handoff. Runtime execution must be verified by a real GitHub Actions dispatch.

## Purpose

Turn the deterministic packages produced from `content/briefs/` into a reviewable GitHub Draft PR. This closes the gap between artifact generation and owner review without granting the content builder publication authority.

## Execution

1. An authorized maintainer manually dispatches the workflow from `main`.
2. The build job checks out `main`, runs the existing package-builder unit tests, and creates packages under the Actions artifact directory.
3. The build job has `contents: read` only and uploads a seven-day artifact.
4. A separate job receives the artifact and has only `contents: write` and `pull-requests: write`.
5. The PR job uses the repository-scoped `GITHUB_TOKEN` to create or update the draft branch `automation/headless-content-review`.
6. The owner reviews the article and evidence manifest, then decides whether to merge the draft PR.

## Guardrails

- Manual dispatch only; no `pull_request` or `push` trigger.
- Both jobs run only when dispatched from `main`.
- Build job cannot write repository contents or pull requests.
- PR creation is isolated in a separate job with scoped permissions.
- Generated content remains draft material and requires human fact-checking.
- No Blogger API call, external publication, deployment, merge, secret mutation, or production setting change occurs.
- The workflow does not call an AI model; it packages the supplied briefs and their evidence deterministically.
- A successful workflow run proves package generation and draft-PR handoff only, not factual accuracy or publication.

## Verification

The offline workflow-contract tests are in `tests/test_headless_content_pr_workflow.py`. GitHub Actions execution, artifact creation, and the resulting draft PR remain **NOT TESTED** until the workflow is manually dispatched from `main` after this change is merged.
