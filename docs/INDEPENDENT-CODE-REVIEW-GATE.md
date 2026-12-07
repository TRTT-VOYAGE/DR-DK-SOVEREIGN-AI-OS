# Independent Code Review Gate

## Purpose

Executable code, tests, configuration and GitHub workflow changes must receive at least one GitHub `APPROVED` review from someone other than the pull-request author. The author cannot approve their own contribution. The latest review state per reviewer is authoritative: a later `CHANGES_REQUESTED` state blocks the gate until the reviewer later approves or the request is dismissed.

## Automation

`.github/workflows/independent-code-review-gate.yml` runs when a pull request is opened, reopened, synchronized or marked ready, and when a review is submitted or dismissed. It uses read-only GitHub permissions, checks live changed-file metadata and review submissions, and fails closed if no independent approval exists for executable changes. Documentation-only changes are marked not applicable for this code-specific gate.

`.github/workflows/merge-eligibility-gate-tests.yml` runs syntax validation and the deterministic merge-eligibility evaluator test suite.

## Required repository configuration

A repository administrator must add the exact check name `Independent code review` as a required status check in the `main` branch rules and require pull-request reviews. Keep administrator bypass disabled where supported. The workflow alone cannot enforce branch protection or make itself a required check.

## Merge safety

This check proves only that GitHub has recorded an independent approval. It does not prove tests, security scans, licence review or deployment readiness. Those remain separate checks. Merge eligibility must also verify the exact tested head SHA, all required checks, zero unresolved review threads, branch protection and explicit owner authorization.

The deterministic evaluator is read-only and never performs a merge. It rejects PR-author self-approval, stale approvals superseded by later change requests, stale tested SHAs, missing checks, bypassable protection and unresolved review threads.

## Verification

Run `node --test tests/test_merge_eligibility_gate.mjs`.