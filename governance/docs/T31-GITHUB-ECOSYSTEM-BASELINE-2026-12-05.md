# T-31 — GitHub ecosystem baseline

**Project:** DR-TRTT-OPS-001  
**Owner scope:** `TRTT-VOYAGE`  
**Date:** 2026-12-05  
**Status:** Discovery snapshot; no repository enrollment or cross-repository execution.

## Live inventory

| Classification | Count |
|---|---:|
| TRTT-VOYAGE repositories returned | 237 |
| Forks | 226 |
| First-party candidates (fork=false) | 11 |
| Public | 234 |
| Private | 3 |

Full repository names, IDs, visibility and default branches are recorded in [the machine-readable inventory](../inventory/t31-github-owner-inventory-2026-12-05.json).

## Interpretation and boundaries

- A fork is an owner-controlled fork, not permission to inspect or modify its upstream source.
- A non-fork is only a first-party candidate; authorship and rights are not established by the fork flag.
- Parent metadata, licences, upstream sync, branch health, CI, security and product role are not yet verified.
- All 237 entries remain `DISCOVERED_NOT_ENROLLED`; runtime is disabled; only `inspect` and `dry_run` are permitted.
- Five additional repositories were returned through a separate `Trttvoyage` organization-member query. They are excluded from the 237-owner-repository count.

## Existing architecture found

- Command Center contains `AI-AGENT-GITOPS-ARCHITECTURE-001.md`, `AUTOMATED-GITOPS-AI-CONTENT-PIPELINE.md`, a repository registry, and `trtt-central-dispatcher.yml`.
- The central dispatcher is a dry-run-only pilot with two selectable targets and read-only permissions.
- OS-AI contains a repository inventory workflow, durable trigger queue, trigger console, control-plane router and bounded execution worker.
- Trigger rules state that queueing does not itself wake ChatGPT or prove AI execution. An authorized Agent Bridge must be configured and tested.

## Current workflow evidence

- [Run 47491634065](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/47491634065): auto-pilot — SUCCESS.
- [Run 47491633040](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/47491633040): execution worker — FAILURE.
- [Run 47491632130](https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/47491632130): control-plane validation — FAILURE.
- Failure root causes have not yet been established. Full OS-AI pipeline health is therefore not PASS.

## Next verification stages

1. Fetch parent metadata for every TRTT-owned fork without inspecting upstream source code; record upstream identity only.
2. Review licence and provenance metadata without assuming commercial-use rights.
3. Classify repository roles and mark task relevance.
4. Diagnose failing OS-AI workflows and add deterministic tests.
5. Keep the 237-repository registry in discovery mode until an explicit reviewed pilot allowlist is ready.
6. Prove a single-repository GitOps transaction end-to-end before expanding.
7. Keep content in reviewable artifacts and drafts; live publication remains owner-gated.

## T-31 result

**PASS:** 237 unique owner repository records collected and cross-checked against 226 fork and 11 non-fork search results.  
**NOT VERIFIED:** parent metadata, source provenance, licence compatibility, repository roles, full account/org coverage, code quality, security and backup restoration.  
**FAIL:** two current OS-AI workflow runs above are failing.  
**NOT TESTED:** cross-repository AI execution and headless publishing.
