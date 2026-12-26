# Mother #682 — Pre-Promotion Remediation Plan

**Status:** PROPOSAL ONLY — awaiting Owner decision  
**Scope:** Resolve the event-integrity validation failure and public/private repository-identity exposure before any Master Promote execution.  
**Safety boundary:** This document does not modify the event log, task records, repository history, access controls, or any other repository. It does not authorize a promotion, child PR creation, merge, force-push, or history rewrite.

## 1. Current evidence

- The latest validation run reports event-hash mismatches on JSONL records 97–101.
- The validator's canonical event hash is SHA-256 over UTF-8 JSON serialized with sorted keys, compact separators, and non-ASCII characters preserved, excluding only the `event_hash` property.
- The same run reports no sequence-gap or previous-hash mismatch; the observed failure is specifically the five event-hash comparisons.
- Three other latest-head workflows completed successfully: independent code review, owner-gated green-merger scenario, and LOOP BOSS structure validation.
- The Permanent Mother Task Pool Validation workflow failed. Therefore the exact-head validation gate is not PASS.
- A separate audit found private repository identifiers in public task-pool/event data. This plan intentionally does not repeat those identifiers.

## 2. Event integrity — proposed append-only repair

**Do not edit or delete existing `events.jsonl` records in this phase.**

1. Preserve the current `events.jsonl` byte-for-byte as the immutable source record.
2. Independently recompute the canonical payload hash for records 97–101 using the checked-in validator algorithm.
3. Produce a separate, reviewable integrity-repair manifest keyed by sequence and event_id. It should record:
   - the SHA-256 of each original raw JSONL line (to prove the source line was not altered);
   - the recomputed canonical event hash;
   - the effective previous-event hash after applying the repair overlay;
   - the reason, repair version, and validation method.
4. Update the validator to verify both layers:
   - original source-line hashes match the immutable source file;
   - the effective event chain, with the explicit repair overlay applied, is contiguous and cryptographically valid.
5. Add regression tests for an untouched valid history, the five repaired records, a modified source line, a missing/altered manifest entry, a broken effective previous-hash link, and an appended valid event.
6. Keep the original `event_hash` values visible in the source log; never silently replace them. The validator must clearly report that records are verified through an explicit repair overlay, not pretend the original embedded hashes were valid.

**Owner decision required:** approve or reject this overlay-based repair design before implementation. If the Owner instead requires the embedded hashes themselves to be rewritten, that is a separate, explicit history-repair decision and must include a preservation copy and documented authorization.

## 3. Public/private identity exposure — containment and remediation

1. Keep Master Promote and all new cross-repository PR work paused.
2. Do not copy, quote, or repeat the exposed private identifiers in new public files, PR descriptions, comments, logs, or reports.
3. Perform a complete read-only exposure inventory across:
   - current PR branch and default branch files;
   - task-pool records and event history;
   - PR descriptions, issue/comment/review content;
   - workflow logs and artifacts, release assets, and other published references where accessible.
4. Report findings with opaque finding IDs, file paths, line numbers, and counts only; do not reproduce the private values.
5. Determine whether the exposure is limited to repository names/identifiers or includes credentials, tokens, private URLs, or other secrets. If credentials are found, notify the Owner and rotate/revoke them immediately using the relevant provider controls.
6. Prepare a redaction proposal for Owner approval. The proposal must preserve a restricted, access-controlled original evidence copy and publish only a sanitized projection. Do not assume a normal follow-up commit removes content from public Git history.
7. If public Git history contains the exposed values, the Owner must explicitly approve the full history-remediation plan before any history rewrite or force-push. That plan must cover affected refs, open PRs, forks, clones, cached views, and GitHub Support escalation where needed.
8. After approval, validate the sanitized public view and rescan all accessible public surfaces. Keep the remediation record free of the values being removed.

## 4. Required gates before Master Promote

All of the following must be true:

- [ ] Owner has approved the event-integrity repair method.
- [ ] Integrity manifest and validator changes are implemented and regression-tested.
- [ ] Owner has approved the privacy-remediation scope and any required history operation.
- [ ] Public surfaces have been sanitized and independently rescanned; no private identifiers remain in the approved public scope.
- [ ] All required workflows on the exact current PR head have completed successfully.
- [ ] Mother #682 remains OPEN and UNMERGED.
- [ ] No repository promotion starts until the preflight is fully clear.

## 5. Authority and stop conditions

- This plan is not an Owner approval to rewrite history, change append-only records, or disclose private data.
- The assistant may prepare evidence and implement only the specific remediation steps the Owner explicitly approves.
- The assistant must stop at PR Staircase Stage 4. Merge remains Owner-only.
- No `MASTER PROMOTE` or `CONTINUE` cycle begins while any hard blocker remains.
- Never claim validation PASS from a queued, skipped, stale, or failed workflow.

**Current decision:** AWAITING OWNER APPROVAL — event integrity and privacy remediation.
