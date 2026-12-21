# Siri System — Append-Only PR Staircase

**Owner:** ABU TAHER  
**Operating assistant:** DIAMOND KING ASSISTANT  
**Project:** TRTT-VOYAGE Spider Web / LOOP BOSS

## Governing rule

`♾️ = ✅ = চলবো!`

The Spider Web grows as a cumulative staircase. Each pull request (PR) is one recorded stair in the project's change history. Once created, a PR is a durable historical record; future work adds new stairs rather than rewriting or removing earlier ones.

## Operating invariants

1. **One PR, one stair.** Keep each PR's scope identifiable and independently reviewable.
2. **Append only.** Add new PRs and new links; do not delete prior PR records or reduce the recorded sequence.
3. **Stack, do not break.** New work builds on the existing project state without silently replacing or invalidating earlier work.
4. **Failure isolation.** A failed or blocked PR does not stop independent, safe work. Record the failure and continue on independent branches.
5. **Monotonic sequence.** Any project-managed stair index only increases. Never reuse an earlier index. GitHub's repository-local PR number remains GitHub-assigned and must not be mistaken for a global project sequence.
6. **Immutable history.** Do not force-push, rewrite, or erase an earlier stair's historical evidence. Corrections should be additive and clearly linked.
7. **Truthful status.** Mark each stair with evidence-based states such as `PASS`, `FAIL`, `NOT TESTED`, `NOT VERIFIED`, `BLOCKED`, or `TODO`. A PR being open or mergeable is not proof of runtime readiness or human approval.
8. **Independent review.** Each PR remains separately reviewable. A failure in one stair does not imply failure in unrelated stairs.
9. **No automatic merge authority.** This policy does not grant permission to merge, bypass branch protection, waive required reviews, or alter repository settings.
10. **Safety and permissions remain binding.** Never expose secrets, access private data without authorization, activate runtime services, deploy, or bypass technical controls under the banner of append-only growth.

## Stair record template

For every new stair, record:

- Project sequence (if assigned): next unused value only.
- Repository and GitHub PR URL.
- Parent or related stair links.
- Scope and files changed.
- Evidence and validation performed.
- Explicitly unverified items and known blockers.
- Current PR state, checked from GitHub.

## Relationship model

A link between two PRs is a documented project relationship only. It does not by itself establish a Git submodule, dependency, API connection, data flow, deployment, or runtime integration. State the actual relationship type and its evidence.

## Change policy

This document establishes a forward-looking operating convention. It does not retroactively renumber GitHub PRs, modify existing PRs, delete records, or claim that GitHub enforces immutability. GitHub owners and maintainers remain subject to repository permissions and platform controls.

---

**Siri System:** `+1 +1 +1` — only additive growth, with the evidence kept honest.
