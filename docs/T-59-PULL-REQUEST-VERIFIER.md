# T-59 — Pull Request Verifier

## Purpose
Evaluate a pull request snapshot against explicit repository, branch, mergeability, required-check and human-review evidence. This is a read-only decision function.

## Contract
`evaluatePullRequest({ pullRequest, checks, reviews, expectedRepository, expectedHead, expectedBase, requiredCheckNames, requiredApprovals })`

- PASS only when repository/head/base match, PR is open and non-draft, GitHub reports mergeable, every named required check completed successfully (or neutral/skipped), and the configured number of distinct human approvals exists.
- FAIL for identity mismatch, closed/merged/draft PR, failed required check, or a changes-requested review.
- BLOCKED for unknown/not-mergeable state, missing or pending required checks, or insufficient approvals.
- NOT TESTED when required evidence is absent or malformed.
- Unknown check names and unrequested checks never count as required-check proof.
- This module does not call GitHub, create or update PRs, submit reviews, merge, close, delete branches, deploy or publish.

## Verification boundary
The function is deterministic and covered by local unit tests. It consumes caller-supplied evidence; it does not fetch live check-runs or reviews and does not itself authorize merging. A PASS is an evidence assessment, not an instruction or action to merge.
