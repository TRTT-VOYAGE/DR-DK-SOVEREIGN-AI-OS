# Six-Hub Factory Interface — DR-DK SOVEREIGN AI OS

**Hub:** Factory / OS-AI  
**Canonical repository:** `TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS`  
**Authorization:** `TRTT-GUP-SPIDER-WEB-ECOSYSTEM-002`  
**Status:** Proposed documentation contract; not a deployed controller or integration.

## 1. Responsibility

The Factory hub owns governed engineering coordination: intake, scoped plans, dependency evidence, quality-gate definitions, repair proposals, feature-branch preparation, PR evidence and audit handoff.

It does not own the CRM product runtime, customer data, publishing content, Blogger theme runtime or the Discovery public registry.

## 2. Six-hub responsibility map

| Hub | Canonical repository | Factory relationship |
|---|---|---|
| Governance | [TheRules](https://github.com/TRTT-VOYAGE/TheRules) | Reads the canonical policy and authorization contract |
| Factory / OS-AI | This repository | Prepares bounded plans and repository-specific PR evidence |
| Discovery | [Discovery Hub](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DISCOVERY-HUB) | Consumes public directory and PLAN_ONLY evidence |
| CRM Product | [TRTT-CLIENTFLOW](https://github.com/TRTT-VOYAGE/TRTT-CLIENTFLOW) | Prepares changes only within the product's own source boundary |
| Publishing | [Publishing Website](https://github.com/TRTT-VOYAGE/TRTT-Voyage-Publishing-Website) | Prepares editorial/publishing workflow changes without publishing |
| Presentation | [Blogger Theme Design Center](https://github.com/TRTT-VOYAGE/TRTTVOYAG-BLOG-THEME-DESIGH-TEST-AND-DAILY-UPDATE-CENTER) | Prepares theme-source changes without live installation |

## 3. GUP handoff contract

**Permitted planning inputs**
- Owner-supplied task scope and explicit authorization reference.
- Public repository identity, visibility, archived state, default branch and observed commit SHA.
- Public README, repository instructions, source paths, licence/security documents and open-PR metadata.
- Source-backed dependency evidence, clearly separated from portfolio navigation links.

**Expected planning outputs**
- Repository-specific task envelope and path boundary.
- Dependency map with evidence references and relationship confidence.
- Readiness and risk record using truthful status labels.
- Proposed minimal change, feature branch, commit and PR evidence package.
- Append-only audit record of actions actually performed.

The documented GUP-00…GUP-08 responsibilities remain planning and governance roles. Their names do not imply nine deployed agents or autonomous write privileges.

## 4. Safety and ownership

- TheRules is the canonical governance source; this repository must not weaken its authorization, privacy or evidence requirements.
- Discovery is a public directory and PLAN_ONLY planning source; a directory edge is not a technical dependency.
- ClientFlow remains the source of truth for CRM product code, customer data and product behavior.
- Publishing remains the source of truth for editorial content and its publishing handoff.
- Presentation remains the source of truth for Blogger theme source and design assets.
- Never copy secrets, customer records, private vault material or connected-account data into Factory artifacts.
- No direct default-branch writes, self-approval, merge, force-push, branch deletion, deployment or production activation.

## 5. Evidence and status

For each proposed target change, record repository, base/head branch, exact paths, commit SHA, PR URL, source evidence, security/privacy review, limitations and Owner action.

Under the current authorization, tests, CI, workflow dispatch, crawler execution and runtime checks are **NOT RUN — OWNER INSTRUCTION**. Do not mark the Factory or another hub runtime-ready based on this document.

## 6. Current relationship status

The six-hub relationship is a public portfolio grouping. No new API, shared database, event bus, runtime dependency, deployment coupling or automated cross-repository write path is created by this document.

**HUMAN LEADS. AI ASSISTS. GITHUB PROVES.**
