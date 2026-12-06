# OS-AI vendored agent resources

This document records two real resources selected from the 30-entry Godown registry. These are source-pinned skill packs, not demo projects or claims of an activated production integration.

## 1. Superpowers engineering methodology

- Source: `TRTT-VOYAGE/superpowers`
- Upstream: `obra/superpowers`
- Pinned source commit: `22f0b463e7a5e579904dd6211a520321035526f7`
- Live upstream main at transfer: same SHA (fork was not behind)
- License: MIT; original LICENSE retained at `.agents/skills/superpowers/LICENSE`
- Installed skill entrypoint: `.agents/skills/superpowers/SKILL.md`
- Transferred references: writing plans, test-driven development, writing good tests, systematic debugging, verification before completion, receiving code review, finishing a development branch.
- Runtime dependency: none for the transferred Markdown workflow references.
- Use: engineering process guidance. It does not grant subagent or local-worktree capabilities.

## 2. Cloudflare security-audit skill

- Source: `TRTT-VOYAGE/security-audit-skill`
- Upstream: `cloudflare/security-audit-skill`
- Pinned source commit: `c1c8a8c1471069fb0e188eeaff69b8e8db6564a8`
- Live upstream main at transfer: same SHA (fork was not behind)
- License: MIT; original LICENSE retained at `.agents/skills/security-audit/LICENSE`
- Installed skill entrypoint: `.agents/skills/security-audit/SKILL.md`
- Transferred: the complete skill folder, reference guides, findings schema, dependency-free Node validators and validator tests.
- Runtime dependency: Node.js for the validators; no third-party npm package is required by these validator scripts.
- Safety boundary: the skill requires source-first defensive review and sandbox controls before running target-controlled code. It does not authorize live production probing.

## Governance

- Each source repository was verified against its exact numeric GitHub ID and canonical name; each source fork's current main SHA matched the upstream main SHA at transfer time.
- MIT license files and source provenance are preserved alongside the resources.
- The resources are discoverable through the repository-level `.agents/skills/` layout in compatible agent runtimes. Runtime discovery/activation in a live OS-AI service remains NOT TESTED.
- OS-AI governance and user instructions take precedence over third-party skill text.
- The remaining 28 Godown resources are not copied in this change. They remain HOLD until their own usefulness, provenance, licensing, dependency, security/privacy and duplicate-destination checks pass.
