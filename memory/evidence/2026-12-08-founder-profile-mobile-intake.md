# OS-AI Evidence — Founder Profile, Six Rules and Mobile Task Intake

- Recorded: 2026-12-08
- Implementation repository: https://github.com/TRTT-VOYAGE/ABU-TAHER
- Pull request: https://github.com/TRTT-VOYAGE/ABU-TAHER/pull/37
- Feature branch: `docs/ashes-king-2027-ecosystem-profile`
- Current implementation head: `d502029922f29cdd0d4895cffd237e394ae87ac2`
- PR status at record time: OPEN, unmerged, GitHub reports mergeable=true.
- Scope: verified founder README ecosystem/profile and stats section; six owner-authored Bengali rules with canonical source; mobile task-intake workflow and verifier.
- Hero asset: existing `assets/brand/abu-taher-founder-profile.svg` retained; proposed PNG path absent.
- Mobile workflow: Owner-account-gated `workflow_dispatch`; validates input, appends an audit-only task request, creates feature branch and opens PR. It does not execute AI/code tasks, merge, publish or deploy.
- Permissions: workflow default `contents: read`; dispatch job only `contents: write` and `pull-requests: write`; PR validation job read-only.
- GitHub Actions run: https://github.com/TRTT-VOYAGE/ABU-TAHER/actions/runs/48043759193 — SUCCESS. Six-rule verifier job PASS; dispatch job SKIPPED as expected for pull_request.
- Manual workflow dispatch / PR creation runtime: NOT TESTED. Repository setting permitting Actions to create PRs: NOT VERIFIED.
- Third-party GHStats rendering and local actionlint/YAML parser: NOT TESTED.
- No merge, deployment, publishing or production setting changed.
