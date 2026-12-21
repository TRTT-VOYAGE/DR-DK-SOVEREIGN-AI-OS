# Six-Hub Responsibility Charter

**Charter:** `TRTT-SIX-HUB-RESPONSIBILITY-CHARTER-001`  
**Human Owner / final authority:** ABU TAHER  
**Control-plane coordinator:** LOOP BOSS  
**AI work partner:** DIAMOND KING ASSISTANT  
**Bounded execution lifecycle:** TRTT LOOP

## 1. Core rule

Each hub owns its own repository source, domain data, licence, runtime and release process. LOOP BOSS coordinates work across hubs; it does not become the owner of their products. ABU TAHER remains the human Owner and final authority.

This charter documents responsibilities. It does not create GitHub permissions, appoint repository maintainers, enable runtime dispatch or grant deployment authority.

## 2. Hub responsibility map

| Hub | Repository | Accountable responsibility | Main outputs |
|---|---|---|---|
| Factory / LOOP BOSS | `TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE` | Task intake, eligibility, routing, STOP/HOLD, evidence coordination | Accepted task envelope, routing decision, evidence report |
| Governance | `TRTT-VOYAGE/TheRules` | Policy, authorization, privacy, licensing and approval boundaries | Versioned rules and authorization references |
| CRM Product | `TRTT-VOYAGE/TRTT-LOOP-BOSS-CRM` | CRM product, client workflows, billing and business reporting | CRM changes, tests and release evidence |
| Discovery | `TRTT-VOYAGE/TRTT-LOOP-BOSS-DISCOVERY` | Public repository discovery, catalogue and provenance-labelled graph | Candidate references, graph snapshots and freshness evidence |
| Publishing | `TRTT-VOYAGE/TRTT-Voyage-Publishing-Website` | Website and editorial/publishing workflow | Website/content changes, build and quality evidence |
| Presentation | `TRTT-VOYAG-BLOG-THEME-DESIGH-TEST-AND-DAILY-UPDATE-CENTER` | Blog theme, templates, responsive visual presentation | Theme/UI changes and visual test evidence |

### Factory / LOOP BOSS
- Accept one bounded task request and validate its authorization reference.
- Check repository identity, exclusions, eligibility, duplicates and allowed paths.
- Route one task to one eligible hub/repository at a time.
- Define acceptance criteria, stop conditions and evidence requirements.
- Collect exact-head PR/check/review evidence; never infer completion.
- Must not acquire product ownership, grant permissions, bypass checks or self-approve. The only merge exception is the narrow TheRules PR #246 GUP delegation; Mother PR #616 remains Owner-only and must stay open.

### Governance / TheRules
- Maintain authoritative policy and approval boundaries.
- Define delegation, privacy, licensing, provenance and review requirements.
- Publish versioned references consumed by Factory.
- A policy link is not itself a task authorization or permission grant.

### CRM Product / TRTT-LOOP-BOSS-CRM
- Own CRM requirements, code, architecture and CRM-specific data.
- Build and test client workflows, billing/invoice features and business reporting within scope.
- Protect customer data; cross-hub disclosure requires a separately approved data contract.
- Return PR, test, privacy/security and release evidence.

### Discovery / Spider Web
- Discover and catalogue public repository metadata within approved scope.
- Distinguish navigation, ownership, dependency, API-contract and runtime-integration edges.
- Attach source, observation time, confidence and freshness to graph evidence.
- Submit candidate references only; discovery never grants write authority.
- **HOLD:** canonical Discovery identity is resolved to `TRTT-VOYAGE/TRTT-LOOP-BOSS-DISCOVERY`; each task still requires authorization, GUP preflight and LOOP BOSS acceptance.

### Publishing
- Own website source, information architecture and editorial workflow.
- Maintain publishing quality, accessibility, responsive behavior, links and metadata.
- Return PR, provenance, build and release evidence.
- Does not access CRM customer data without a separate approved contract.

### Presentation
- Own theme source, templates, visual tokens and presentation behavior.
- Implement responsive layouts and accessibility-conscious components.
- Validate rendering, navigation, assets and supported breakpoints.
- Return visual/test evidence and PR details; does not own editorial approval or CRM data.

## 3. GUP Loop — cross-hub task planning responsibility

GUP is the shared task-planning and Child PR preflight function across the six hubs. It is an internal LOOP BOSS component, **not a seventh hub** and not the owner of any target repository.

- Receive one candidate from Spider Web and one bounded authorization context from LOOP BOSS.
- Identify exactly one owning Hub and verify its canonical repository before planning.
- Check repository eligibility, exclusions, instructions, licence/provenance, dependencies, open PRs/issues, default branch and exact base SHA.
- Define one focused Child PR: allowed paths, acceptance criteria, expected checks, risks, stop conditions and evidence requirements.
- Return the plan and preflight evidence to LOOP BOSS. Only LOOP BOSS may accept the task envelope for TRTT LOOP execution.
- If repository identity, owner hub, authorization, duplicate state or evidence is missing/conflicting, return **HOLD** rather than guessing.

GUP cannot grant permissions, change another hub's ownership, access cross-hub customer data, self-approve, merge, write directly to a default branch, silently fan out or renew authorization.

## 4. Decision rights

| Decision | Accountable authority | Required gate |
|---|---|---|
| Global governance, permissions, exclusions and scope expansion | ABU TAHER | Explicit Owner approval |
| Task eligibility, routing and STOP/HOLD | LOOP BOSS | Existing task authorization and evidence |
| Repository-local implementation | Owning Hub | Accepted task envelope, required checks and review |
| Mother PR #616 and all Owner-only changes | ABU TAHER | Owner review and merge; #616 remains OPEN and unmerged |
| Eligible GUP Child PR merges | DIAMOND KING ASSISTANT under TheRules PR #246 | Exact seven-repository scope and all required gates only |
| Production release/deployment or production data change | ABU TAHER unless separately delegated | Explicit authorization and release evidence |

## 5. Mandatory hand-off contract

Every cross-hub task proposal must identify:
- Task ID and authorization reference
- Source hub and target hub
- Canonical repository and branch
- Allowed paths and purpose
- Inputs and data classification
- Acceptance criteria and stop conditions
- Required evidence and session/expiry boundary

A result returned to Factory must include repository, branch, exact head SHA, PR URL, changed paths, check statuses, review state, known risks and merge state only when GitHub confirms it.

**No implicit hand-off:** a repository link, graph edge, PR or task mention does not transfer ownership, credentials, permissions or data access.

## 6. Escalation and STOP/HOLD

- Unknown or conflicting repository identity → **HOLD**.
- Missing authorization or policy conflict → **HOLD**.
- Cross-hub data request without an approved data contract → **STOP**.
- Scope drift, duplicate PR, stale head or missing required check → **HOLD**.
- Security, privacy, licensing or provenance concern → **STOP and escalate to ABU TAHER**.

## 7. Boundaries and readiness

Permanently excluded repositories remain outside this charter:
- `TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING-PRIVATE-VAULT`
- `TRTT-VOYAGE/DR-DK-IDEAS-GODOWN`
- `TRTT-VOYAGE/DK-IDEAS-GODOWN`

Named hub maintainers: **NOT ASSIGNED**. Runtime enforcement and cross-hub transport: **NOT IMPLEMENTED**. Discovery identity: **RESOLVED**; task routing remains gated by task-specific authorization, GUP preflight and LOOP BOSS acceptance. Production readiness and deployment authority: **NOT CLAIMED / NOT GRANTED**.

See [machine-readable charter](./six-hub-responsibility-charter.json) and [six-hub topology](./six-hub-system-map.json).
