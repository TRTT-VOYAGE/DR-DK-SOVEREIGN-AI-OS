# Independent Code Review and Solo-Owner Merge Policy

## Purpose

This repository supports two truthful review modes. Independent human review is preferred when an independent reviewer is available. When the repository has a single owner and no independent reviewer, the workflow reports `NOT REQUIRED — SOLO OWNER MODE`; it does not create, simulate or imply an approval. PR-author self-approval never counts.

The latest review state per reviewer is authoritative. An outstanding independent `CHANGES_REQUESTED` review fails the review gate until it is later approved or dismissed.

## Automation

`.github/workflows/independent-code-review-gate.yml` inspects changed-file metadata and submitted reviews using read-only GitHub permissions. It:
- records PASS when an independent GitHub APPROVED review exists;
- reports NOT REQUIRED — SOLO OWNER MODE when no independent approval exists;
- fails when an independent reviewer has an outstanding CHANGES_REQUESTED review;
- marks documentation-only changes not applicable.

The solo-owner status is not a human review and is not proof that code is defect-free. It only prevents a missing second person from deadlocking the review-status workflow.

`.github/workflows/merge-eligibility-gate-tests.yml` runs Node syntax validation and deterministic tests.

## Merge safety

Keep pull requests mandatory. Keep required CI, security and policy checks enabled. Do not disable all branch protection to solve the reviewer shortage. The deterministic evaluator can require one independent approval or use `requiredApprovals: 0` for solo-owner mode. In both modes it still requires an open, mergeable PR; exact tested head SHA; all configured required checks green; verified branch protection; zero unresolved review threads; and explicit owner authorization.

The evaluator is read-only and never merges. The owner inspects the PR and performs the merge. A green solo-owner review status does not replace tests, security scans, licence review, runtime smoke tests or owner inspection.

## Verification

Run:
```sh
node --check agent-bridge/merge-eligibility-gate.mjs
node --test tests/test_merge_eligibility_gate.mjs
```
