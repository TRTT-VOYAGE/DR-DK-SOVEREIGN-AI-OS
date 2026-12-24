# LOOP BOSS — DIAMOND KING LOOP
## Operating Contract and Six-Hub Routing

**Contract ID:** `TRTT-LOOP-BOSS-001`  
**System of record:** `TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE`  
**Human Owner / final authority:** ABU TAHER  
**AI execution partner:** DIAMOND KING ASSISTANT  
**Status:** DOCUMENTED OPERATING DESIGN — runtime automation and cross-repository integrations are not implied.

> HUMAN LEADS. AI ASSISTS. GITHUB PROVES.

## 1. Control-hub decision

**`TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE` is the LOOP BOSS orchestration hub.** Its repository role is the governed software factory and orchestration control plane: it coordinates work, routes tasks, defines acceptance gates, prepares Child PRs, and records evidence.

This is an orchestration responsibility, not ownership of every product or service. Each hub retains its own source code, data, runtime, licence, technical boundaries, and maintenance responsibility.

**TRTT-Spider-Graph-Engine is a supporting graph-topology component, not the LOOP BOSS control plane.** Its own contract defines offline structural validation of caller-supplied graph snapshots. It does not own the canonical registry, GUP planner, or Discovery control plane. A graph edge or directory listing is not proof of a runtime integration.

## 2. Six-hub routing map

| Hub | Canonical repository | LOOP responsibility |
|---|---|---|
| Factory / LOOP BOSS | [TRTT-LOOP-BOSS-CORE](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE) | Orchestration, task routing, execution boundaries, quality gates, PR preparation and evidence index |
| Governance | [TheRules](https://github.com/TRTT-VOYAGE/TheRules) | Owner authority, policies, authorization contracts, privacy and governance evidence |
| CRM Product | [TRTT-LOOP-BOSS-CRM](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CRM) | CRM product logic, client workflows, invoices and business reporting |
| Discovery | [TRTT-LOOP-BOSS-DISCOVERY](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-DISCOVERY) | Public repository discovery, catalogue presentation and navigation |
| Publishing | [TRTT-Voyage-Publishing-Website](https://github.com/TRTT-VOYAGE/TRTT-Voyage-Publishing-Website) | Public website, editorial workflow and publishing experience |
| Presentation | [TRTTVOYAG-BLOG-THEME-DESIGH-TEST-AND-DAILY-UPDATE-CENTER](https://github.com/TRTT-VOYAGE/TRTTVOYAG-BLOG-THEME-DESIGH-TEST-AND-DAILY-UPDATE-CENTER) | Blogger theme, visual presentation and responsive design |

Supporting components such as [TRTT-LOOP-BOSS-GRAPH-ENGINE](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-GRAPH-ENGINE), Spider Agent Engine, Spider GitHub Insights, Spider Project Directory, Repo Standards and Spider Web Framework may provide bounded capabilities when separately authorized. They do not become additional operating hubs or acquire control-plane authority merely by being linked.

### 2.1 Connected six-hub hand-off contract

The [six-hub topology](../../loop-boss/architecture/six-hub-system-map.json) defines the operating connections without transferring source ownership or granting blanket write permission:

- **Governance → Factory:** TheRules supplies policy and Owner-authorization references; ABU TAHER remains final authority.
- **Discovery → Factory:** public candidate metadata must include canonical identity, graph snapshot, edge provenance and freshness. The canonical public Discovery identity is `TRTT-VOYAGE/TRTT-LOOP-BOSS-DISCOVERY` (repository ID `1491147427`). Every task still requires fresh provenance, task-specific Owner authorization, GUP preflight and LOOP BOSS acceptance.
- **Factory → CRM / Publishing / Presentation:** LOOP BOSS/GUP may route one bounded task envelope to one eligible product repository only after repository-specific authorization and duplicate/scope checks.
- **CRM / Publishing / Presentation → Factory:** return PR URL, exact head SHA, CI/check evidence, review state and merge evidence only when confirmed by GitHub.
- **No direct product-to-product data flow** is implied between CRM, Publishing and Presentation. Any future data/API integration requires a separate interface contract, data classification, Owner authorization and tests.

DIAMOND KING ASSISTANT, GUP, TRTT LOOP, Spider Web and ONE CONTINUOUS WORK CYCLE are internal roles/components supporting the Factory workflow; they are not extra operating hubs. Each product hub retains its own source, data, runtime, licence and release responsibility.

All edges are documented hand-offs only. Cross-hub transport, automatic dispatch, shared databases and production integration remain NOT IMPLEMENTED / NOT VERIFIED. See the architecture validator and deterministic test added with the topology.

## 3. Unified operating cycle

`SPIDER WEB CONNECT → GUP CHILD PR → LOOP → CHECK → BUILD → VERIFY → REPEAT`

1. **SPIDER WEB CONNECT:** Read the approved public registry and repository-specific instructions. Confirm repository identity, ownership, visibility, default branch, hub role, exclusions, dependencies and existing open PRs.
2. **GUP CHILD PR:** Select one authorized, meaningful, non-duplicate task. Create one feature branch and one normal Child PR for one repository and one coherent change.
3. **LOOP:** Route the task to the correct hub and supporting component. Keep product logic in its owning repository; use documented interfaces rather than copying code or assuming integration.
4. **CHECK:** Validate the exact PR head and diff. Run relevant available checks. Record PASS, FAIL, NOT TESTED, NOT VERIFIED, BLOCKED or TODO accurately. Missing checks are not PASS.
5. **BUILD:** Implement or repair only the authorized scope. Read back changed files, review the diff, and preserve provenance and repository policy.
6. **VERIFY:** Record the current GitHub PR state, head SHA, check results, review state, blockers and links to evidence. A merged PR or passing CI does not by itself prove deployment or production readiness.
7. **REPEAT:** Continue only with another independently authorized and eligible task. Each `♾️` work session is bounded; it does not create background execution.

### 3.1 LOOP BOSS ↔ TRTT LOOP connection

**LOOP BOSS is the controller/orchestrator; TRTT LOOP is the bounded execution cycle inside Part 06 (LOOP).** The Control Plane validates authorization, selects the target hub/repository, owns lifecycle state and makes stop/HOLD decisions. TRTT LOOP executes only the approved task and returns phase outputs and evidence to LOOP BOSS. TRTT LOOP is not a second control plane and cannot grant itself authority.

TRTT LOOP phases:

`CONNECT → PLAN → BUILD → CHECK → VERIFY → REPORT → REPEAT`

- **CONNECT:** confirm approved Spider Web registry entry, repository identity, instructions, exclusions, ownership and existing PRs.
- **PLAN:** GUP prepares one authorized, meaningful, non-duplicate Child PR plan with allowed paths and acceptance criteria.
- **BUILD:** implement only the approved scope on a feature branch.
- **CHECK:** validate exact head SHA, diff, tests, required checks, review requirements and policy gates.
- **VERIFY:** read back GitHub state and distinguish PASS from NOT TESTED / NOT VERIFIED.
- **REPORT:** return PR URL, changed paths, commit/head SHA, check evidence, blockers and required Owner action.
- **REPEAT:** begin another bounded task only when independently authorized and eligible.

The factory-level route above remains the overall hub workflow. The TRTT LOOP sequence is the detailed execution protocol within its LOOP stage; it does not override the factory route or governance gates.

Every handoff must carry a unique task ID and idempotency key, authorization reference, one repository/base branch, allowed paths, acceptance criteria, expected checks, evidence references and stop conditions. Each phase returns task ID, phase, status, input/output references, head SHA when applicable, evidence references and any blocker.

Stop and return control to LOOP BOSS on missing authority, excluded/private/externally governed targets, duplicates, scope drift, stale heads, failed or missing required checks, unmet review requirements, or privacy/licensing/provenance/dependency concerns. Retries are bounded and idempotent.

See the [TRTT LOOP Execution Contract](../../loop-boss/loop/TRTT-LOOP-EXECUTION-CONTRACT.md) for the phase and handoff contract.

## 4. Owner authority and merge boundary

- ABU TAHER is the human Owner and retains strategic direction, scope authority and revocation control.
- The active TheRules portfolio delegation authorizes DIAMOND KING to prepare, implement, test, validate, repair and merge eligible routine Trigger-authorized PRs within its scope, without a separate internal per-PR Owner approval.
- GitHub-enforced human reviews, required checks, branch protections, rulesets, repository permissions and security controls remain mandatory. Never self-approve, bypass or weaken them.
- Mother, Child and Grandchild are task-lineage labels; none creates extra permissions or exempts a PR from repository/GitHub gates.
- Releases, production deployments, live publication, DNS/domain changes, repository/account permissions, branch-protection/ruleset changes, destructive actions and paid commitments remain separately gated and require explicit Owner authorization where applicable.
- If scope, authorization, dependency impact or required evidence is unknown, HOLD and report the exact blocker.

The canonical precedence and merge-eligibility procedure is recorded in [Portfolio Delegation Precedence](./PORTFOLIO-DELEGATION-PRECEDENCE-2026-12-24.md). The [Compounding PR Promotion Contract](./COMPOUNDING-PR-PROMOTION-CONTRACT.md) defines the paired-idea and evidence-gated parent/child growth process.

## 5. Exclusions and data boundaries

The following repositories and aliases are permanently excluded from inspection for work, modification and targeting:

- `TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING-PRIVATE-VAULT`
- `TRTT-VOYAGE/DR-DK-IDEAS-GODOWN`
- `TRTT-VOYAGE/DK-IDEAS-GODOWN`

Never copy private source, credentials, personal data or raw private records into public repositories, PRs, issues, logs or artifacts. Public Spider Web links describe discovery/navigation only unless a separate technical contract and runtime evidence establish more.

## 6. Evidence record for each Child PR

Record at least:

- Repository, PR URL/number, title, base/head branch and exact base/head SHA.
- Task purpose, changed paths, relevant dependencies and authorization boundary.
- Exact checks, workflow links, timestamps and conclusions.
- Review status, mergeability, conflicts, stale-head state and known blockers.
- Final PR state and merge commit only when GitHub confirms it.
- Explicit untested or unverified capabilities.

Use evidence labels consistently: `PASS`, `FAIL`, `NOT TESTED`, `NOT VERIFIED`, `BLOCKED`, `TODO`, and `HOLD`.

## 7. Acceptance boundary

This document establishes a routing, handoff and execution contract. It does **not** prove that cross-repository APIs, automated dispatch, live graph synchronization, always-on agents, deployment pipelines or runtime integrations are implemented or operational. Those capabilities remain **NOT TESTED / NOT VERIFIED** until separately implemented, authorized and evidenced.

**ABU TAHER — HUMAN OWNER / FINAL AUTHORITY**  
**DIAMOND KING ASSISTANT — AI EXECUTION PARTNER**

**YOU ASSIST, I LEAD. GITHUB PROVES.**

## 8. Twelve-part responsibility charter

The detailed responsibility, hand-off, gate-ownership and stop-condition matrix is maintained in the [LOOP BOSS Twelve-Part Responsibility Charter](./LOOP-BOSS-12-PART-RESPONSIBILITY-CHARTER.md). That charter assigns duties without claiming runtime implementation or weakening the Owner's authority.
