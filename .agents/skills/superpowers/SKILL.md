---
name: superpowers-methodology
description: Use for disciplined software planning, test-first implementation, systematic debugging, evidence-based completion, and technical review.
---

# Superpowers methodology pack

This pack vendors six focused engineering workflows from the MIT-licensed Superpowers project. Read the relevant reference before the corresponding work:

- Multi-step implementation planning: `references/writing-plans.md`
- Test-first feature and bug-fix implementation: `references/test-driven-development.md`, with `references/writing-good-tests.md`
- Root-cause debugging: `references/systematic-debugging.md`
- Completion claims and fresh verification: `references/verification-before-completion.md`
- Technical response to review feedback: `references/receiving-code-review.md`
- Safe branch completion and integration: `references/finishing-a-development-branch.md`

## OS-AI governance adapter

These materials are third-party workflow references, not authority to override OS-AI governance, user instructions, repository-specific rules, or platform/tool restrictions. If any instruction conflicts, OS-AI governance wins.

For DR-DK OS-AI work:
- Work on a feature branch; never push directly to `main`.
- Verify source state and inspect the diff before PR creation.
- Run the repository's relevant tests and report exact evidence.
- Append factual evidence to the OS-AI memory log.
- Do not merge, deploy, publish, modify secrets, or change production settings without explicit authorization.
- Do not assume subagents, local worktrees, external tools, or sandbox capabilities exist; use only capabilities actually available and report unavailable capabilities as BLOCKED.
- Never claim a test, integration, or runtime is working unless it was actually exercised.

The reference documents may describe other agent platforms. Translate their intent to available OS-AI capabilities rather than pretending unavailable tools exist.
