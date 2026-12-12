# 👑💎 DR-DK Master Trigger — T-OS-100

## One-tap launch

After this change is merged to `main`, open the [T-OS-100 GitHub Actions page](../actions/workflows/master-os-trigger.yml) and tap **Run workflow**.

Direct URL: https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/workflows/master-os-trigger.yml

## What this trigger actually does today

- Runs the read-only owner-affiliated repository inventory auditor.
- Captures repository visibility, fork/parent/source, default branch, license metadata, README link classifications.
- Produces JSON and CSV evidence artifacts.
- Does not write to target repositories, create child PRs, merge, deploy, publish, or modify secrets/settings.

## Required owner setup

Create an Actions repository secret named `OS_AUDIT_TOKEN` with a GitHub token authorized to read the repositories intended for the audit. Grant the minimum read-only repository permissions needed. Never put the token in source files or chat.

If the secret is missing or lacks access, the run must report BLOCKED/FAIL rather than claim success.

## Execution phases and truth boundary

T-OS-100 is the master entry point for a staged 100-task program. The current executable stage is T-001–T-010 (read-only repository intelligence). The remaining engines—OS core, GitOps child-PR dispatcher, agent factory, SaaS, CRM, EPM, content and release QA—are NOT IMPLEMENTED until code and live integration evidence exist.

One central OS workflow cannot merge source changes into multiple independent repositories in one PR. Cross-repository changes must be delivered as separate child PRs, with approvals and checks respected.

## Safety

- Workflow permission: `contents: read`.
- No direct writes to `main` or other repositories.
- No automatic merge, deployment, publication, secret mutation, or production setting changes.
- External link checking is optional and read-only.
- Artifact retention: 30 days.
