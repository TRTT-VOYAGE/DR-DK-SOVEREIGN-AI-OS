# GUP — Part 05

Convert one Owner-authorized task into one bounded plan for one eligible repository and one coherent change.

Preflight: repository instructions, public/Owner-controlled status, exclusions, default branch SHA, open PRs/issues, upstream/fork, licence, provenance and dependencies. Define minimal paths, acceptance criteria, risk and stop conditions.

Output includes task ID, repo, base SHA, branch, allowed paths, purpose, checks, dependency evidence, duplicate scan and authorization reference. No duplicate, security, Mother PR or broad refactor under this routine.

## Spider Web Loop hand-off

GUP receives exactly one candidate from the [Spider Web Loop](../loop/spider-loop/README.md). GUP plans and preflights one focused Child PR; TRTT LOOP then runs the bounded execution phases. After Owner-reviewed merge is independently verified, the cycle may return to Spider Web for a fresh candidate. No automatic merge or permission renewal.

## Six-Hub responsibility connection

GUP is the shared planning/preflight component for all six operating hubs—not an additional hub and not a repository owner.

1. Spider Web supplies one evidence-backed candidate.
2. LOOP BOSS validates authorization, canonical repository identity, exclusions and scope.
3. GUP identifies the single owning Hub, inspects repository readiness, checks duplicates/dependencies/licence/provenance and captures the exact base SHA.
4. GUP returns one bounded Child PR plan to LOOP BOSS.
5. LOOP BOSS accepts or HOLDs the task envelope; only an accepted envelope proceeds to TRTT LOOP.
6. The owning Hub retains its source, data and release accountability and returns PR/check evidence.

The six-hub responsibility source of truth is [the charter](../architecture/six-hub-responsibility-charter.md). Discovery remains HOLD until its canonical repository identity is reconciled. GUP does not grant permissions, dispatch across repositories, access another hub's private data, merge or auto-renew authorization. Runtime dispatch remains NOT IMPLEMENTED.
