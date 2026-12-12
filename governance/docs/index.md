# DR-DK-SOVEREIGN-AI-OS — Documentation

> **Repository ID:** 1475803227  
> **Verified GitHub visibility:** private (2026-12-05)  
> **Role:** Governance and orchestration control plane

The parent control plane for repository identity, policy, task routing, GitOps, verification, approval boundaries and append-only memory. It coordinates work but does not collapse the nine repositories into one codebase.

## Start here

- [Architecture and boundaries](handbook/architecture.md)
- [Getting started](handbook/getting-started.md)
- [Operating guide](handbook/operations.md)
- [Security and privacy](handbook/security.md)
- [Troubleshooting](handbook/troubleshooting.md)
- [Evidence and change records](handbook/evidence.md)

## Repository boundaries

One task is routed to one authorized repository unless a scoped cross-repository manifest explicitly names each target. No fuzzy repository aliases, silent write fan-out, direct main writes, secret handling in chat or unverified runtime claims.

## Related workspaces

- [DR-DK SOVEREIGN AI OS](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS) — governance and orchestration
- [TRTT Voyage ALL-LIVE](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-ALL-LIVE) — public content and publishing workspace
- [Diamond King Command Center](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-) — operator interface


## Existing documentation

Existing files under docs/ and any legacy wiki/ directory are retained. This handbook is additive; it does not replace existing policies, project records, wiki pages or source files.

## Evidence standard

Use **PASS**, **FAIL**, **NOT TESTED**, **NOT VERIFIED** and **BLOCKED** accurately. A documented design or workflow file is not proof of a working external integration or production operation.
