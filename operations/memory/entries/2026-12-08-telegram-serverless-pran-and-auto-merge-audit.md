# 2026-12-08 — Telegram Serverless PRAN and auto-merge audit

Date: 2026-12-08
Owner: TRTT-VOYAGE
Related PRs:
- Publishing / Telegram Serverless: https://github.com/TRTT-VOYAGE/TRTT-Voyage-Publishing-Website/pull/212
- OS-AI fleet control plane: https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/pull/498

## Verified Telegram Serverless facts
- Official Telegram Serverless documentation describes hosted bot handlers, Mini App endpoints, persistent database/KV, background tasks/schedules, and static Mini App hosting.
- Mini App static output is served at `https://app<app_id>.tgcloud.ai/` after `tgcloud push`.
- CLI credential is a separate Telegram Serverless CLI Access token resolved through `TGCLOUD_TOKEN`; it is not the GitHub fleet token and not the Bot API token.
- Official docs describe BotFather enablement and the manual `tgcloud push` workflow.
- Source: https://core.telegram.org/bots/serverless

## Publishing PR #212 implementation
- Added `tgcloud.jsonc` with `pran-invoice` as static source.
- Added Serverless `handlers/message.js`, authenticated `endpoints/health.js`, and scheduled `tasks/publishNews.js`.
- News schedule is disabled by default until the Owner creates the distinct DR-DK OS News channel and provides its actual chat id.
- News task uses Blogger JSON feeds, creates a no-send baseline, and persists each successfully delivered item immediately in Telegram KV.
- Added owner-gated manual deployment workflow using `TGCLOUD_TOKEN`.
- Removed the duplicate GitHub Actions news sender and external Bot API menu workflow.
- PRAN invoice app still creates local drafts and print/PDF only; it does not save invoices in the cloud database or process payments.
- WhatsApp and existing TRTT Telegram destinations are unchanged.

## Test evidence
- Publishing PR #212 head: `4b0b210af9a851d0fb449a4213eced4a5deccb0c`.
- GitHub Actions run 48049847730 (TRTT Repository CI): PASS.
- GitHub Actions run 48049847795 (PR Asset & Syntax Validation): PASS.
- GitHub Actions run 48049847826 (TRTT 24/7 Development Pipeline): PASS.
- GitHub Actions run 48049847831 (Documentation Build): PASS.
- GitHub Actions run 48049847729 (GitHub Pages Safe Build): build PASS; deploy job SKIPPED.
- `npm test`: 48 Node tests passed, 0 failed, 0 skipped across command-center (30), identity (9), PRAN invoice (4), and Telegram Serverless contract tests (5).
- Live Telegram Serverless deployment, BotFather activation, channel delivery, and bot menu test: NOT TESTED; no `TGCLOUD_TOKEN` was accessed or used.

## Auto-merge audit
- Live repository metadata: Publishing and OS-AI report `allow_auto_merge=false`; 8 of the 9 designated repositories report false, while ABU-TAHER reports true.
- Branch-protection read requests returned HTTP 403 `Resource not accessible by integration`; required reviews and required status checks therefore remain NOT VERIFIED.
- No repository setting was changed. No auto-merge was enabled. No PR was merged.
- Automatic merge cannot safely be enabled across the fleet until branch protections and required checks are independently verified; owner-authored PRs must not self-approve.

## Nine-repository snapshot
All nine designated repositories report owner TRTT-VOYAGE, admin permission, and default branch main.
- Publishing Website: main `d7ef513`, open PR #212.
- DR-DK-SOVEREIGN-AI-OS: main `9d9db5b`, open PR #498.
- Command Center: main `9360449`, no open PR.
- Learning Journey: main `4c43dda`, 5 open PRs (#38–#42).
- DR-DK-SAAS-NEW: main `43f66a5`, 3 open PRs (#25–#27).
- ABU-TAHER: main `f1f4362`, 4 open PRs (#34–#37).
- DK-IDEAS-GODOWN: main `0401181`, 22 open PRs.
- Private Vault: main `c22b502`, no open PR.
- Private Algorithm Free Utility Hub: main `3009759`, no open PR.

## Readiness and limits
- Retain the previously used nine-repository readiness rubric and score: 38.3% overall.
- Retain the previously evidenced 251-owned-fork inventory as historical PR #498 evidence; this session did not revalidate all 251 targets or execute the rollout.
- Fleet readiness remains 10%; receipt receiver is not a task execution engine. No end-to-end cross-repository runtime integration is verified.
- Next: Owner review/merge PR #498 and PR #212; then enable Telegram Serverless in BotFather, store the separate CLI token in GitHub Actions secret TGCLOUD_TOKEN, deploy manually, and verify a real Telegram bot/Mini App/channel round trip.
