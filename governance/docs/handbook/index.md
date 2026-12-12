# DR-DK Sovereign AI OS — Governance handbook

> **Repository:** TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS  
> **Repository ID:** 1475803227  
> **Visibility checked:** private (2026-12-05)

This is the curated handbook home for this repository. It documents the repository's role and verified operating guidance without claiming that untested integrations or production capabilities are live.

## Central navigation

- [Nine-repository Wiki index](nine-repository-index.md) — the directory for all nine independent repository handbooks.

## Handbook

- [Architecture and boundaries](architecture.md)
- [Getting started](getting-started.md)
- [Operating guide](operations.md)
- [Security and privacy](security.md)
- [Troubleshooting](troubleshooting.md)
- [Evidence and change records](evidence.md)

## Existing repository documentation

- [Repository registry](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/blob/main/docs/REPOSITORY-REGISTRY.md)
- [Nine-repository separation contract](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/blob/main/docs/NINE-REPOSITORY-IDENTITY-AND-SEPARATION-CONTRACT.md)
- [Security baseline](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/blob/main/docs/SECURITY-BASELINE.md)
- [License and provenance](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/blob/main/docs/LICENSE-AND-PROVENANCE.md)

## Build and preview

From the repository root, install the pinned documentation tool and run:

~~~bash
python -m pip install mkdocs==1.6.1
mkdocs serve
mkdocs build --strict
~~~

The MkDocs site is built only from docs/handbook/. Existing root docs/ and wiki/ files remain preserved as source records.

## Change and evidence rules

Use feature branches and pull requests. Record exact commit SHAs, tests, workflow runs and GitHub read-back. Use PASS, FAIL, NOT TESTED, NOT VERIFIED and BLOCKED accurately.
