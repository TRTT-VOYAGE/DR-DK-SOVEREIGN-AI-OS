# LOOP BOSS — DIAMOND KING LOOP
## Operating Contract and Six-Hub Routing

**Contract ID:** `TRTT-LOOP-BOSS-001`  
**System of record:** `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`  
**Human Owner / final authority:** ABU TAHER  
**AI execution partner:** DIAMOND KING ASSISTANT  
**Status:** DOCUMENTED OPERATING DESIGN — runtime automation and cross-repository integrations are not implied.

> HUMAN LEADS. AI ASSISTS. GITHUB PROVES.

## 1. Control-hub decision

**DR-DK-SOVEREIGN-AI-OS is the LOOP BOSS orchestration hub.** Its repository role is the governed software factory and orchestration control plane: it coordinates work, routes tasks, defines acceptance gates, prepares Child PRs, and records evidence.

This is an orchestration responsibility, not ownership of every product or service. Each hub retains its own source code, data, runtime, licence, technical boundaries, and maintenance responsibility.

**TRTT-Spider-Graph-Engine is a supporting graph-topology component, not the LOOP BOSS control plane.** Its own contract defines offline structural validation of caller-supplied graph snapshots. It does not own the canonical registry, GUP planner, or Discovery control plane. A graph edge or directory listing is not proof of a runtime integration.

## 2. Six-hub routing map

| Hub | Canonical repository | LOOP responsibility |
|---|---|---|
| Factory / LOOP BOSS | [DR-DK-SOVEREIGN-AI-OS](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS) | Orchestration, task routing, execution boundaries, quality gates, PR preparation and evidence index |
| Governance | [TheRules](https://github.com/TRTT-VOYAGE/TheRules) | Owner authority, policies, authorization contracts, privacy and governance evidence |
| CRM Product | [TRTT-CLIENTFLOW](https://github.com/TRTT-VOYAGE/TRTT-CLIENTFLOW) | CRM product logic, client workflows, invoices and business reporting |
| Discovery | [GitHub-SEO-Spider-Web](https://github.com/TRTT-VOYAGE/GitHub-SEO-Spider-Web-) | Public repository discovery, catalogue presentation and navigation |
| Publishing | [TRTT-Voyage-Publishing-Website](https://github.com/TRTT-VOYAGE/TRTT-Voyage-Publishing-Website) | Public website, editorial workflow and publishing experience |
| Presentation | [TRTTVOYAG-BLOG-THEME-DESIGH-TEST-AND-DAILY-UPDATE-CENTER](https://github.com/TRTT-VOYAGE/TRTTVOYAG-BLOG-THEME-DESIGH-TEST-AND-DAILY-UPDATE-CENTER) | Blogger theme, visual presentation and responsive design |

Supporting components such as [TRTT-Spider-Graph-Engine](https://github.com/TRTT-VOYAGE/TRTT-Spider-Graph-Engine), Spider Agent Engine, Spider GitHub Insights, Spider Project Directory, Repo Standards and Spider Web Framework may provide bounded capabilities when separately authorized. They do not become additional operating hubs or acquire control-plane authority merely by being linked.

## 3. Unified operating cycle

`SPIDER WEB CONNECT → GUP CHILD PR → LOOP → CHECK → BUILD → VERIFY → REPEAT`

1. **SPIDER WEB CONNECT:** Read the approved public registry and repository-specific instructions. Confirm repository identity, ownership, visibility, default branch, hub role, exclusions, dependencies and existing open PRs.
2. **GUP CHILD PR:** Select one authorized, meaningful, non-duplicate task. Create one feature branch and one normal Child PR for one repository and one coherent change.
3. **LOOP:** Route the task to the correct hub and supporting component. Keep product logic in its owning repository; use documented interfaces rather than copying code or assuming integration.
4. **CHECK:** Validate the exact PR head and diff. Run relevant available checks. Record PASS, FAIL, NOT TESTED, NOT VERIFIED, BLOCKED or TODO accurately. Missing checks are not PASS.
5. **BUILD:** Implement or repair only the authorized scope. Read back changed files, review the diff, and preserve provenance and repository policy.
6. **VERIFY:** Record the current GitHub PR state, head SHA, check results, review state, blockers and links to evidence. A merged PR or passing CI does not by itself prove deployment or production readiness.
7. **REPEAT:** Continue only with another independently authorized and eligible task. Each `♾️` work session is bounded; it does not create background execution.

## 4. Owner authority and merge boundary

- ABU TAHER is the human Owner and final authority.
- The assistant may inspect, plan, implement within authorization, test, document and prepare Child PRs.
- **The Owner reviews and merges PRs. The assistant must not self-approve, impersonate the Owner, merge, bypass protections, or treat a verbal workflow trigger as a substitute for repository authorization.**
- The applicable TheRules authorization, repository rules, required human reviews, exact-head required checks and GitHub permissions control every action.
- Governance changes, Mother PRs, repository settings, branch protection, rulesets, secrets, deployments, destructive actions and external-service changes remain Owner-controlled.
- If scope, authorization, dependency impact or required evidence is unknown, HOLD and report the blocker.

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

This document establishes a routing and operating contract. It does **not** prove that cross-repository APIs, automated dispatch, live graph synchronization, always-on agents, deployment pipelines or runtime integrations are implemented or operational. Those capabilities remain **NOT TESTED / NOT VERIFIED** until separately implemented, authorized and evidenced.

**ABU TAHER — HUMAN OWNER / FINAL AUTHORITY**  
**DIAMOND KING ASSISTANT — AI EXECUTION PARTNER**

**YOU ASSIST, I LEAD. GITHUB PROVES.**


## 8. Twelve-part responsibility charter

The detailed responsibility, hand-off, gate-ownership and stop-condition matrix is maintained in the [LOOP BOSS Twelve-Part Responsibility Charter](./LOOP-BOSS-12-PART-RESPONSIBILITY-CHARTER.md). That charter assigns duties without claiming runtime implementation or weakening the Owner's authority.
