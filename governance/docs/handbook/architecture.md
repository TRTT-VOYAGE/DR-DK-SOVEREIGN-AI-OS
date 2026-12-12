# Architecture and repository boundaries

## Purpose

The parent control plane for repository identity, policy, task routing, GitOps, verification, approval boundaries and append-only memory. It coordinates work but does not collapse the nine repositories into one codebase.

## Position in the DR-DK ecosystem

Founder intent is recorded in the authorized work request. The OS-AI control plane validates repository identity and governance, then routes a scoped task to this repository. Work is proposed on a feature branch, reviewed through a pull request, checked with relevant tests and read back from GitHub before integration.

## This repository owns

- Governance and orchestration control plane.
- Its own source files, documentation, tests, issues, pull requests and release evidence.
- Repository-specific operating instructions and verified status records.

## This repository does not own

- The central registry and cross-repository governance policy (OS-AI).
- The operator-facing command interface (Command Center).
- Another repository's source of truth, credentials, history or release decision.

## Change flow

~~~text
Owner request → identity check → scoped feature branch → implementation
→ tests and diff review → pull request → authorized integration → evidence log
~~~

Cross-repository changes require an explicit manifest naming every repository and its individual files, branch, checks and PR. No implicit fan-out is allowed.
