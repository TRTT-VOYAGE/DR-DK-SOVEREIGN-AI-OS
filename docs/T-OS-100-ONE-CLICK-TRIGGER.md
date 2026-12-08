# T-OS-100 — One-click Master Trigger

**Status:** Implemented in a feature-branch proposal; it becomes manually runnable after this workflow is merged into the repository's default branch.

## How to run

1. Open the repository's **Actions** tab.
2. Select **T-OS-100 Master Trigger**.
3. Press **Run workflow**.
4. Keep **Confirm this run is read-only** set to `YES_READ_ONLY`.
5. Optionally enable external README link checks, then press **Run workflow**.

Direct Actions page: https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/workflows/t-os-100-master-trigger.yml

## What this trigger actually does

- Runs the OS Python regression suite.
- Runs the read-only GitHub owner-repository inventory and README-link auditor.
- Produces JSON and CSV evidence artifacts and a GitHub Actions run summary.
- Uses `DR_DK_OS_TOKEN` repository secret when configured; otherwise it falls back to the workflow's restricted `GITHUB_TOKEN`. The fallback may not have permission to enumerate every owner repository. Treat a short/empty inventory as incomplete, not proof that no repositories exist.
- Does not write to other repositories, create branches/PRs, merge, publish, deploy, change secrets, or change production settings.

## Security and readiness boundary

This is the first safe one-tap trigger, not a claim that the full 100-task SaaS/CRM/EPM factory is complete. Cross-repository execution is deliberately disabled until repository ownership, permissions, per-repository workflows, and approval gates are verified. Each future code change must be proposed through a feature branch and PR. Production and merge actions remain human-approved.

## Evidence labels

- **PASS:** tests and audit steps complete with inspectable artifact.
- **PARTIAL:** audit ran but some repositories, README files, or links were not fully checked.
- **BLOCKED:** token permissions or runtime dependencies prevented the audit.
- **NOT TESTED:** downstream SaaS/CRM/EPM runtime integrations.
