# TRTT Voyage — Owner-Only Trigger Operating Mode

**Project:** DR-TRTT-OPS-001  
**System:** DR-DK SOVEREIGN AI OS 👑💎  
**Owner:** Abu Taher — Diamond Raja  
**Execution agent:** Diamond King  
**Scope:** TRTT-VOYAGE-owned repositories only

## Non-negotiable scope

1. Work only in repositories owned or controlled by the verified `TRTT-VOYAGE` GitHub owner.
2. Do not audit, clone, modify, dispatch workflows to, open issues/PRs in, or otherwise operate on repositories owned by other people or organizations.
3. TRTT-owned forks/adaptations remain separate owner-controlled repositories. Do not inspect or modify their upstream source repositories. Do not work on a TRTT-owned adaptation unless it is required by the one task selected.
4. If an external dependency is genuinely necessary, identify the exact dependency and reason, check its licence/security implications, and ask Abu Taher before bringing the minimum required component into a TRTT-owned repository. Preserve attribution and licence obligations.
5. One trigger means one task. Do not add unrelated audits, builds, cleanups, publishing or backup stages.

## Trigger catalogue

| GitHub trigger | Intended task | Safety boundary |
|---|---|---|
| `FIRST_PARTY_REPOSITORY_AUDIT` | Inspect only selected TRTT-owned repositories | Read-only until a separate scoped PR is prepared |
| `BUILD_ONE_TRTT_TASK` | Build or fix one explicitly described TRTT task | Feature branch, tests, PR |
| `VERIFY_PR` | Inspect one PR, checks, reviews and mergeability | Read-only |
| `MERGE_RETRY` | Re-check one previously blocked PR | Merge only after code review, fresh head SHA, successful required checks and GitHub-enforced rules |
| `STATUS_REFRESH` | Refresh GitHub work/PR status | Read-only |
| `MEMORY_UPDATE` | Append one evidence-backed memory record | Append-only; read back before PASS |

## What the GitHub button actually does

The workflow `.github/workflows/trtt-sovereign-trigger.yml` exposes a manual GitHub Actions trigger. It validates the selected command, checks the TRTT-VOYAGE owner boundary, reads PR metadata when requested, and creates a durable issue in the Sovereign OS repository.

**Important limitation:** GitHub Actions does not automatically start a ChatGPT conversation or wake the Diamond King model. The workflow currently creates a visible queue record; it does not itself execute AI reasoning, write project code, or merge a PR. Because the Sovereign OS repository is private, the dashboard links to the authenticated Actions page rather than attempting an unauthenticated public API request for run details. An authorized Agent Bridge is required for true button-to-agent execution. Until that bridge is configured and tested, report it as **NOT VERIFIED / BLOCKED**, never as live autonomous execution.

## Merge retry and waiting guidance

- The agent must inspect the exact PR diff, current head SHA, mergeability, reviews, required checks and repository protections before merging.
- Never bypass required reviews, branch protection, failing checks or security gates.
- If checks are queued or in progress, wait for GitHub to finish. A practical retry interval is **5 minutes**; if still pending, wait another 5 minutes and trigger again.
- If GitHub reports a protection/review/permission block, waiting alone will not fix it. Report the exact required action instead.
- A successful merge must be confirmed by fetching the PR again and reading back the merged files from the default branch.

## Evidence required for every trigger

Record the timestamp, command, exact scope, issue/run URL, decisions, changed files, branch, commit, PR, tests, merge status and read-back result in:

- `Diamond King/memory/trtt_memory_log.md`
- `Diamond King/trttmagic.html`

No secret values may be stored. Use secret names only.
