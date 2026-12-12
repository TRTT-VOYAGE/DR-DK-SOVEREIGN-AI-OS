# T-60 — Merge Eligibility Gate

## Purpose
A read-only, fail-closed gate that evaluates whether a pull request has sufficient evidence to be considered eligible for a separately authorized human merge.

## Required evidence
- PR is open, explicitly unmerged and non-draft; GitHub mergeability is true.
- PR head SHA, current head SHA and tested head SHA are identical.
- Branch protection is enabled, requires status checks and PR reviews, and does not permit admin bypass.
- Every explicitly named required check completed with success, neutral or skipped conclusion.
- No changes-requested review; configured number of distinct approvals exists.
- No unresolved review threads.
- Explicit owner merge authorization is present.

## Outcomes
- PASS: all evidence is present and consistent.
- FAIL: a required check failed or a reviewer requested changes.
- BLOCKED: policy, identity, freshness, approvals or review-thread conditions are not satisfied.
- NOT TESTED: required evidence is absent or malformed.

## Safety
This module performs no GitHub calls and no mutation. It never merges, closes, retargets or modifies a PR. PASS is an assessment only, not a merge action or standing authorization. The caller must obtain and validate all live evidence; live integration is NOT TESTED.
