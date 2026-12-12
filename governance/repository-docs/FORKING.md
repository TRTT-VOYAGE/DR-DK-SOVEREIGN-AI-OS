# Forking and fleet automation

## What a fork gives you

A fork gives you a copy of this repository's Git history at the time you fork it. It does not grant access to TRTT Voyage accounts, private repositories, secrets, deployments or other repositories.

## The DR-DK fleet vision

The target architecture is one governed control repository coordinating up to 1,000 registered repositories through reusable workflows and shared policy contracts. This is a roadmap target, not a verified one-click capability.

Every target must be registered with its owner-approved purpose, provenance and license. Use a narrowly scoped GitHub App, read-only discovery, a dry-run, a reviewed execution plan, explicit approval for writes, repository-specific tests and auditable results.

## Safety gates

- No all-repository token by default.
- No actions on unregistered repositories.
- No direct push to protected branches.
- No publishing, deployment, DNS, billing or secret rotation by default.
- Preserve upstream licenses, attribution and provenance.
- Stop on permission errors, failed checks, unexpected files or scope drift.
- A successful trigger is not proof of completed work.

**Current status:** the 1,000-repository target is PLANNED / NOT VERIFIED as an end-to-end live capability. Forking alone does not activate fleet automation.
