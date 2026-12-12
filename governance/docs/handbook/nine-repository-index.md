# Nine-repository Wiki index

This page is the central navigation directory for the nine independently governed TRTT Voyage / DR-DK repositories. Each handbook lives in its own repository; the index does not merge their code, history, permissions or ownership boundaries.

## Repository directory

| Repository handbook | Immutable ID | GitHub visibility checked 2026-12-05 | Role |
|---|---:|---|---|
| [TRTT-VOYAGE-ALL-LIVE (open PR preview)](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-ALL-LIVE/blob/docs/wiki-mkdocs-20261205/docs/handbook/index.md) | 1397728099 | public | Website, editorial, travel information, digital tools and publishing handoff |
| [DR-DK-SOVEREIGN-AI-OS](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/blob/main/docs/handbook/index.md) | 1475803227 | private | Governance, registry, orchestration, GitOps and memory control plane |
| [TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-/blob/main/docs/handbook/index.md) | 1471727658 | public | Operator command desk, trigger interface, navigation and evidence |
| [TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-/blob/main/docs/handbook/index.md) | 1474749756 | public | Human–AI learning journal, milestones and project journey |
| [DR-DK-SAAS-NEW](https://github.com/TRTT-VOYAGE/DR-DK-SAAS-NEW/blob/main/docs/handbook/index.md) | 1475402329 | private | Independent browser tools and SaaS product portfolio |
| [ABU-TAHER](https://github.com/TRTT-VOYAGE/ABU-TAHER/blob/main/docs/handbook/index.md) | 529331693 | public | Founder profile, professional portfolio and evidence presentation |
| [DK-IDEAS-GODOWN](https://github.com/TRTT-VOYAGE/DK-IDEAS-GODOWN/blob/main/docs/handbook/index.md) | 1474891277 | private | Ideas warehouse, research intake, provenance and promotion |
| [TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND-KING--PRIVATE-VAULT/blob/main/docs/handbook/index.md) | 1471738231 | private | Continuity, protected memory references and recovery guidance |
| [TRTT-VOYAGE-ALL-BACK-UP](https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-ALL-BACK-UP/blob/main/docs/handbook/index.md) | 1471725091 | private | Backup and recovery copy; not canonical source of truth |

## Operating rules

- Use the exact repository full name and immutable ID; never route by fuzzy aliases.
- Each repository remains its own source of truth for code, issues, pull requests, releases and tests.
- Route one scoped task to one repository unless an explicit manifest names every cross-repository target and file scope.
- Use feature branches and pull requests; do not write directly to main.
- Verify tests, diffs and GitHub read-back before integration.
- Do not infer a live integration from documentation, a dashboard card or a workflow file.
- Publishing, deployment, secrets, access changes and destructive operations require separate authorization.
- Treat visibility as mutable metadata; re-check it before sharing content.

## Documentation architecture

Each repository handbook uses Markdown under docs/handbook/ and a local MkDocs configuration. The build workflow runs mkdocs build --strict on pull requests and documentation changes to main. Existing root docs/ and legacy wiki/ material remain preserved and are not silently migrated.

The current rollout has eight merged handbooks. ALL-LIVE's handbook is on an open PR because unrelated repository checks still fail; its documentation build itself passed. See the relevant repository PR before treating that handbook as merged.

## Evidence labels

PASS · FAIL · NOT TESTED · NOT VERIFIED · BLOCKED

This index is a navigation and governance document, not proof of end-to-end cross-repository automation or a published documentation website.
