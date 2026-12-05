# 👑💎 DR-DK SOVEREIGN AI OS — Wiki Start Here

**Owner:** ABU TAHER — DIAMOND RAJA  
**AI collaborator:** DIAMOND KING  
**Program reference:** T-0 / 300  
**Last navigation review:** 2026-12-05

> One governed ecosystem. Nine independent product boundaries. Evidence before claims.

This guide is the front door to the version-controlled knowledge base in `/wiki`. It adds navigation and context; it does not replace or remove existing pages. The GitHub-native Wiki tab is a separate surface and was not independently inspected in this review.

## Quick navigation

| Area | Open |
|---|---|
| System design and boundaries | [Architecture](Architecture.md) |
| Owner rules and delivery gates | [Governance](Governance.md) |
| Multi-repository workflow concept | [Automation](Automation.md) |
| Product names and verified mappings | [Product Registry](Product-Registry.md) |
| Task-counting and acceptance rules | [T-0 / 300 Program](T0-300-Program.md) |
| Product maturity and release gates | [SaaS Roadmap](SaaS-Roadmap.md) |
| Append-only task evidence | [Memory and Audit Ledger](Memory-and-Audit-Ledger.md) |
| Permissions and security requirements | [Security and Access Control](Security-and-Access-Control.md) |
| Recovered trigger requirements | [T-4 GitHub-First Program](T4-GitHub-First-Program.md) |
| Existing Wiki home | [Home](Home.md) |

## Operating model

The portfolio is a target architecture, not a claim that nine production SaaS products or a live multi-repository control plane already exist.

```mermaid
flowchart TD
    O[Owner: ABU TAHER] --> G[DR-DK OS-AI governance]
    G --> C[Command Center]
    C --> R[Scoped repository tasks]
    R --> P1[Independent product repositories]
    R --> P2[Independent product repositories]
    R --> E[Checks, PRs and audit evidence]
```

The diagram describes the intended coordination model. It does not prove that dispatch, shared identity, databases, deployments, or autonomous execution are live.

## Delivery path

1. Read the applicable repository instructions and the relevant Wiki pages.
2. Confirm one bounded task, its acceptance criteria, and the exact repositories affected.
3. Work on a feature branch; keep product and repository boundaries intact.
4. Run relevant tests and checks. Mark anything not run as **NOT TESTED**.
5. Read changed files back and inspect the exact diff.
6. Open a PR with evidence, limitations, and rollback notes.
7. Verify merge and release state independently; never equate a merged PR with a production deployment.

## Evidence language

| Label | Meaning |
|---|---|
| **PASS** | A defined check was run and passed |
| **FAIL** | A defined check failed |
| **NOT TESTED** | No test was run |
| **NOT VERIFIED** | The claim or external state was not independently confirmed |
| **BLOCKED** | A prerequisite prevents progress |
| **WAITING FOR OWNER** | Owner review or a decision is required |
| **ROADMAP** | Intended future capability, not implemented |

## Non-negotiable safeguards

- Preserve existing pages, source files, history, and third-party attribution.
- No direct push to `main`; use a focused feature branch and PR.
- Never fabricate tests, repository mappings, merge state, deployment state, or product readiness.
- Keep secrets out of source, Wiki pages, prompts, logs, and artifacts.
- Do not copy private Godown or Vault material into public repositories.
- Use least privilege and verify every cross-repository permission independently.

## Product registry and current truth

Use the [Nine-Product Registry](Product-Registry.md) as the authoritative page for product roles, exact repository mappings, and verification notes. Do not copy unverified mappings into other pages or silently substitute similarly named repositories.

## Continue reading

- [Home](Home.md)
- [Architecture](Architecture.md)
- [Governance](Governance.md)
- [Automation](Automation.md)
- [Product Registry](Product-Registry.md)
- [SaaS Roadmap](SaaS-Roadmap.md)
- [Memory and Audit Ledger](Memory-and-Audit-Ledger.md)
- [Security and Access Control](Security-and-Access-Control.md)
- [T-4 GitHub-First Program](T4-GitHub-First-Program.md)
