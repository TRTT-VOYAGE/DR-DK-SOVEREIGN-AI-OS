# Legacy Pull Request Exclusion Policy

**Project:** DR-TRTT-OPS-001  
**Effective cutoff:** 2026-11-29 22:37 CET  
**Status:** Applied to the open-PR snapshot; policy documentation is proposed on a feature branch.

## Purpose

Start a clean, forward-only merge queue without allowing the accumulated historical pull requests to reappear as new merge candidates.

## Legacy classification

Every pull request that was already open at the effective cutoff is classified as **legacy** and must carry the GitHub label `legacy-excluded`.

The initial GitHub inventory contained 31 open PRs across these repositories:
- `TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-`
- `TRTT-VOYAGE/TRTT-VOYAGE-BLOGGER-BACK-UP`
- `TRTT-VOYAGE/TRTT-VOYAGE-NEWS-MY-FIRST-PROJECT`

The `legacy-excluded` label was successfully applied to all 31 PRs in that inventory.

## New merge queue rules

1. New merge-queue discovery must exclude every PR carrying `legacy-excluded`.
2. A PR belongs to the new queue only if it was created after the effective cutoff and is not labelled `legacy-excluded`.
3. Re-check the PR's current state, head SHA, diff, required checks, reviews, review threads, merge conflicts, branch protection and deployment side effects before considering it merge-ready.
4. Do not infer merge readiness from the `mergeable` field alone.
5. Keep the queue forward-only. Do not silently reintroduce legacy PRs.

## Non-destructive treatment

This policy does not close, merge, delete, rebase, retarget, or rewrite any legacy PR. Existing PRs and their history remain intact. The label is a queue-classification marker only.

## Query guidance

For inventory, retrieve open PRs and filter out the `legacy-excluded` label. GitHub's date search qualifiers are day-granular, so they are not sufficient by themselves to enforce the exact cutoff timestamp. Use the label as the authoritative exclusion marker.

## Verification

- Open PR inventory: 31.
- Label action result: 31/31 successful.
- PR state changes: none requested or performed.
- Documentation, memory log and HTML mirror: proposed in feature branch; merge not performed.
- GitLab mirror: not tested.
