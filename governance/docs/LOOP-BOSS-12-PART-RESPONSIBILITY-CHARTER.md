# LOOP BOSS — Twelve-Part Responsibility Charter

**Contract ID:** `TRTT-LOOP-BOSS-RESP-001`  
**Parent contract:** [LOOP BOSS Operating Contract](./LOOP-BOSS-DIAMOND-KING-LOOP-OPERATING-CONTRACT.md)  
**Human Owner / final authority:** ABU TAHER  
**AI execution partner:** DIAMOND KING ASSISTANT  
**Status:** RESPONSIBILITY DESIGN — implementation and runtime operation require separate evidence.

> ONE CONTROL PLANE. TWELVE CLEAR RESPONSIBILITIES. HUMAN OWNER RETAINS FINAL AUTHORITY.

## Responsibility map

| # | Part | Primary responsibility | Required output |
|---:|---|---|---|
| 1 | Architecture | Define system boundaries, components, contracts, flows and decision records. Prevent overlapping authority and undocumented coupling. | Versioned architecture map, component contracts and change-impact notes. |
| 2 | Control Plane | Coordinate the work lifecycle; accept a bounded trigger, create a task record, route work and enforce stop/hold decisions. It coordinates but does not own every hub's product logic. | Task envelope, routing decision, current lifecycle state and hand-off record. |
| 3 | Registry | Maintain the approved public repository catalogue: canonical name, URL, hub role, owner/control classification, default branch, status, exclusions and known dependencies. | Validated registry entries with source and last-checked evidence. |
| 4 | Spider Web | Discover and connect eligible public repositories through registry-backed relationships; classify edges as navigation, dependency, API or runtime only when evidence supports the classification. | Repository graph snapshot, discovery results and edge provenance. |
| 5 | GUP | Turn an approved task into a small, single-repository, non-duplicate Child PR plan. Check existing PRs/issues, scope, ownership and authorization before proposing work. | Child PR brief: purpose, paths, acceptance criteria, risk, dependencies and branch/PR plan. |
| 6 | LOOP | Orchestrate the agreed sequence: CONNECT → GUP → LOOP → CHECK → BUILD → VERIFY. Track state, retries and hand-offs without silently expanding scope or running indefinitely. | Traceable state transitions, bounded execution record and next-step decision. |
| 7 | CHECKS | Independently assess the exact base/head diff, policy, formatting, tests, workflows, dependencies, conflicts and required reviews. Missing evidence never counts as success. | Check matrix with PASS / FAIL / NOT TESTED / NOT VERIFIED / BLOCKED / HOLD and evidence links. |
| 8 | BUILD | Implement only the approved change in the owning repository and feature branch. Preserve existing conventions, minimize blast radius and avoid unrelated refactors. | Reviewable code/docs change, commit SHA, changed-file list and local validation results. |
| 9 | EVIDENCE | Keep an auditable record of task origin, authorization, repository/PR identity, exact SHAs, checks, reviews, blockers and final outcome. Distinguish observed facts from assumptions. | Append-only evidence entry and linked verification report. |
| 10 | Integrations | Define and validate explicit interfaces between the six hubs and supporting components. Specify owner, direction, payload, authentication boundary, failure behavior and test evidence. | Interface contract and integration test plan; no link alone is proof of integration. |
| 11 | Governance | Enforce Owner authority, repository-specific rules, exclusions, privacy, licence/provenance, approval and merge boundaries. Stop work when authorization is missing or ambiguous. | Authorization decision, policy reference and HOLD/blocker record when needed. |
| 12 | Tests | Verify each part and the end-to-end workflow using deterministic, synthetic or approved test fixtures. Cover normal, failure, duplicate, stale-head and permission-denied paths. | Test cases, results, reproducible commands and coverage gaps. |

## Ownership and separation of duties

- **ABU TAHER — Human Owner:** final authority for scope, governance, approvals, review and merge.
- **DIAMOND KING ASSISTANT — AI execution partner:** may inspect authorized public resources, plan, implement within scope, run available checks, document evidence and prepare PRs. It must not impersonate the Owner, self-approve or bypass protections. Merge execution is permitted only under the narrow, separately merged TheRules PR #246 GUP delegation and never applies to Mother PR #616.
- **Each hub repository — domain owner:** retains its own source code, product logic, data, runtime, release process and repository policy.
- **LOOP BOSS — coordinator:** routes and records work; it does not override hub ownership or governance.
- **CHECKS and TESTS — independent gates:** BUILD cannot mark its own unverified work as PASS. EVIDENCE records the result; it does not manufacture a passing result.

## Mandatory hand-off contract

Every task passed between parts must carry:
1. A unique task identifier and originating trigger.
2. Target repository and hub role, with exclusion and ownership checks.
3. Authorization source and allowed scope.
4. Expected result, acceptance criteria and affected paths.
5. Dependency and interface references, with evidence classification.
6. Current state, responsible part, timestamp and next permitted action.
7. Check/evidence links and explicit unknowns or blockers.

A missing required field produces **HOLD**, not an inferred approval.

## Operating sequence and gate ownership

1. **Architecture + Governance** establish boundaries and authorization.
2. **Registry + Spider Web** identify eligible targets and evidence-backed relationships.
3. **Control Plane + GUP** create a bounded, non-duplicate task and Child PR plan.
4. **LOOP** coordinates hand-offs and state transitions.
5. **CHECKS** validates the exact proposed change before and after BUILD.
6. **BUILD** makes only the approved change.
7. **TESTS** execute relevant tests; **EVIDENCE** records immutable references and outcomes.
8. **Integrations** validates any explicitly declared cross-hub interface.
9. **Human Owner** retains final authority. The only narrow exception is eligible GUP Child PR merge execution delegated by TheRules PR #246 after all exact-scope, exact-head, required-check, required-human-review, repository-policy and mergeability gates pass. No automation may treat PR creation, a green check, or mergeability as Owner approval. Mother PR #616 remains OPEN and unmerged.

## Stop conditions

Set **HOLD** when any of the following applies:
- Target is excluded, private, archived, externally governed or not confirmed eligible.
- Authorization, repository ownership or permitted scope is missing or unclear.
- A duplicate/open PR, conflict, stale head or unexpected diff is detected.
- Required checks/reviews are missing, pending, skipped-but-required or failing.
- Sensitive data, secrets, licensing/provenance concerns or an unapproved dependency change appears.
- The task requires settings changes, branch-protection changes, deployments, destructive actions or other Owner-only operations.

## Truth and readiness boundary

This charter assigns responsibilities; it does not claim that all twelve parts are implemented, connected, automated or production-ready. Each capability must be marked **PASS** only with current, reproducible evidence. Otherwise use **NOT TESTED**, **NOT VERIFIED**, **TODO**, **BLOCKED** or **HOLD**.

**ABU TAHER — HUMAN OWNER / FINAL AUTHORITY**  
**DIAMOND KING ASSISTANT — AI EXECUTION PARTNER**

**YOU ASSIST, I LEAD. GITHUB PROVES.**
