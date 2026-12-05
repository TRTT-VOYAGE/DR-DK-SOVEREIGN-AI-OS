# T-2 — GitOps and Headless Editorial Pipeline Implementation

**Date:** 2026-12-05  
**Repository:** TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS  
**Branch:** feature/t2-headless-editorial-pr-first-20261205  
**Scope:** Make the fork-template daily editorial workflow PR-first and enforce its permission boundary with offline regression tests.

## Baseline findings

- The OS-AI repository already contains a GitOps/content-pipeline specification, a read-only sovereign router, a task queue/Agent Bridge codebase, and a fork-template RSS/evidence-aware draft generator.
- The template's previous `.github/workflows/daily-editorial-draft.yml` requested repository contents write permission in one job and used `git commit` plus `git push`. That could write directly to whichever branch the workflow checked out, including the default branch.
- The draft generator and RSS collector are draft/evidence tools. They do not independently fact-check claims, invoke an AI model, publish to Blogger, or deploy a product.
- The template is nested under `templates/DR-DK-FORK-TEMPLATE/` in this OS-AI repository. GitHub does not execute this nested workflow as a repository-root workflow. It becomes active only after the template is copied to the root of a standalone fork repository.

## Changes in this PR

1. Split the daily editorial workflow into two jobs:
   - `build-draft`: contents read only; collect metadata, run syntax/regression tests, generate the draft, and upload the editorial package as a short-lived artifact.
   - `open-draft-pr`: contents write + pull-requests write only; download the package and use `peter-evans/create-pull-request@v7` to create/update a **draft PR** on `automation/editorial-draft-YYYY-MM-DD`.
2. Removed direct `git commit` and `git push` steps from the workflow.
3. Added offline governance tests that assert read-only build permissions, isolated PR write permissions, artifact transfer, draft-PR branch naming, and absence of direct push/publish/deploy commands.
4. Updated the template README to explain the new permission split and review-only behavior.

## Safety boundary

- No default-branch write is performed by the workflow.
- No PR merge, Blogger publication, production deployment, external distribution, or secret/settings change is included.
- The workflow uses the repository-provided `GITHUB_TOKEN`; it does not request a PAT or cross-repository credential.
- The PR job has only the repository contents and pull-request permissions needed to propose the draft.
- The workflow is not live in this OS-AI repository while nested in the template directory.

## Verification plan and evidence

- Run the new offline governance test with Python unittest.
- Run the existing template Python test suite and compile the template scripts.
- Read back all changed files from the feature branch.
- Check the branch diff and PR metadata.
- GitHub Actions CI status is reported separately from local/connector test execution.

## Status

**IMPLEMENTATION:** PR-first workflow and guard tests added.  
**LIVE TEMPLATE SCHEDULE:** NOT ACTIVE from this nested directory.  
**LIVE GITHUB ACTIONS RUN:** NOT TESTED until the change is merged and copied into a standalone template repository.  
**CONTENT FACT-CHECK:** HUMAN REVIEW REQUIRED.  
**PUBLICATION / DEPLOYMENT:** NOT PERFORMED.  
**PR MERGE:** OWNER ONLY.
