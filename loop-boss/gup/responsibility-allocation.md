# GUP Loop — Responsibility Allocation

**Charter:** `TRTT-GUP-RESPONSIBILITY-ALLOCATION-001`  
**Status:** Documented role allocation only. Functional seats are logical duties, not named human appointments or autonomous agents.

## Command and accountability

- **ABU TAHER — Human Owner:** direction, task-specific authorization and final authority.
- **DIAMOND KING ASSISTANT — AI work partner:** intake framing, permitted coordination and evidence-backed reporting.
- **LOOP BOSS — Control plane:** validates authorization/scope/identity and independently accepts or HOLDs the execution envelope.
- **GUP — Shared planning engine:** prepares one complete, evidence-backed plan for one repository and one owning Hub.
- **TRTT LOOP — Execution engine:** executes only the task envelope accepted by LOOP BOSS.
- **Owning Hub — Source accountability:** remains accountable for its repository's source, data, licence, product semantics and release quality.
- **Spider Web — Candidate source:** supplies one candidate with provenance; it does not authorize or execute.

## GUP functional responsibility seats

| Seat | Responsibility | Required output |
|---|---|---|
| GUP-01 Intake & Task Coordinator | Normalize one request, task ID, authorization reference and one candidate | Task intake |
| GUP-02 Authorization Evidence Clerk | Record authorization scope and evidence; mark unknown as NOT VERIFIED | Authorization evidence |
| GUP-03 Candidate & Provenance Analyst | Validate candidate provenance, graph snapshot and freshness | Candidate evidence summary |
| GUP-04 Hub & Canonical Identity Resolver | Resolve exactly one Hub and canonical repository; ambiguity means HOLD | Hub/repository binding |
| GUP-05 Repository & Policy Auditor | Inspect instructions, licence, provenance, dependencies boundary, base branch and exact SHA | Repository preflight |
| GUP-06 Dependency & Duplicate Analyst | Check dependencies and overlapping PRs/issues | Dependency/duplicate report |
| GUP-07 Scope & Acceptance Architect | Define bounded paths, acceptance criteria, expected checks and stop conditions | Single-repository plan |
| GUP-08 Evidence & Handoff Registrar | Record references, timestamps, exact SHAs and status; return results | Evidence bundle and handoff |
| GUP-09 Plan Completeness Reviewer | Check plan completeness; cannot approve execution | Completeness result |

These seats may be performed as logical steps by the GUP workflow. They do not imply nine people, nine services or autonomous agents.

## RACI and decision rights

| Activity | Responsible | Accountable |
|---|---|---|
| Direction and authorization | ABU TAHER | ABU TAHER |
| Candidate provenance | Spider Web | Spider Web source owner |
| Intake and preflight plan | GUP | GUP planning function |
| Canonical identity and exclusion gate | GUP prepares evidence | LOOP BOSS |
| Execution-envelope acceptance | LOOP BOSS | LOOP BOSS under Owner authorization |
| Bounded execution | TRTT LOOP | LOOP BOSS for envelope compliance; Owning Hub for source accountability |
| Verification and evidence return | TRTT LOOP; GUP records | LOOP BOSS |
| Owner-only review and merge | ABU TAHER | ABU TAHER |

## Mandatory handoffs

1. **Spider Web → GUP:** one candidate plus source reference, graph snapshot, observation time and freshness evidence.
2. **GUP → LOOP BOSS:** task ID, authorization, candidate, one Hub/repository, exact base SHA, allowed paths, acceptance criteria, expected checks, stop conditions, duplicate scan, licence/provenance and open risks.
3. **LOOP BOSS → TRTT LOOP:** only an independently accepted task envelope.
4. **TRTT LOOP → GUP:** actual changed paths, phase results, test results, exact head SHA and verification evidence.
5. **GUP → Owner report:** status, evidence, unresolved risks and any Owner decision required.

## Decision boundaries

- GUP can **prepare, inspect, recommend, record, reject incomplete plans and HOLD**.
- GUP cannot **authorize, grant/renew permissions, accept its own plan for execution, dispatch directly, expand scope, merge or alter repository settings**.
- LOOP BOSS accepts or HOLDs the execution envelope; GUP cannot bypass it.
- TRTT LOOP cannot begin before acceptance and cannot expand the accepted paths.
- The Owning Hub retains its own repository/product accountability; no implied cross-Hub data access.
- Discovery remains HOLD until ABU TAHER reconciles the canonical repository identity discrepancy.

## STOP / HOLD

Missing authority, identity conflict, excluded/private target, stale evidence, duplicate work, unknown licence/provenance, unresolved dependency, missing exact base SHA, unbounded scope or missing checks => **HOLD**.

Scope drift, unauthorized write/permission request, secret exposure, unexpected destructive action or ownership/provenance conflict => **STOP** and escalate to LOOP BOSS; Owner-only decisions go to ABU TAHER.

**Not assigned:** named human maintainers, live worker identities and production service ownership.  
**Runtime:** NOT IMPLEMENTED. **Permission transfer:** NONE. **Production readiness:** NOT CLAIMED.
