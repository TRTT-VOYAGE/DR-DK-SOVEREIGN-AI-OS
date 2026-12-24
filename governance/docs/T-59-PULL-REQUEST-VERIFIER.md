# T-59 — Pull Request Verifier

## Purpose
Evaluate a pull request snapshot against explicit repository, branch, mergeability, required-check and human-review evidence. This is a read-only decision function.

## Contract
`evaluatePullRequest({ pullRequest, checks, reviews, expectedRepository, expectedHead, expectedBase, requiredCheckNames, requiredApprovals })`

- PASS only when repository/head/base match, the PR is open and non-draft, GitHub reports mergeable, every named required check completed successfully (or neutral/skipped), and the configured number of distinct independent human approvals exists.
- FAIL for identity mismatch, closed/merged/draft PR, failed required check, or the latest review from an independent reviewer being `CHANGES_REQUESTED`.
- BLOCKED for unknown/not-mergeable state, missing or pending required checks, insufficient independent approvals, or a latest reviewer state that is not an approval.
- NOT TESTED when required evidence is absent or malformed, including missing PR-author identity when approvals are required.
- The PR author is never counted as an independent approver.
- Only the latest submitted review per reviewer is authoritative. A later approval supersedes that reviewer's earlier `CHANGES_REQUESTED` state; a later comment or dismissal does not preserve an earlier approval.
- Unknown check names and unrequested checks never count as required-check proof.
- This module does not call GitHub, create or update PRs, submit reviews, merge, close, delete branches, deploy or publish.

## Verification boundary
The function is deterministic and covered by local unit tests. It consumes caller-supplied evidence; it does not fetch live check-runs or reviews and does not itself authorize merging. A PASS is an evidence assessment, not an instruction or action to merge.
