# 2026-12-08 — Scenario Control Menu implementation

Owner: TRTT-VOYAGE
Related implementation: https://github.com/TRTT-VOYAGE/TRTT-Voyage-Publishing-Website/pull/212

## Problem found
The Publishing Website's ASHES KING Command Center exposed public GitHub telemetry and a link-oriented site menu, but did not have a governed menu-click scenario execution endpoint.

## Code delivered in Publishing Website PR #212
- `ashes-king-command-center.html`: added a GitHub-style monochrome Scenario Control panel with four click-to-run menu actions (News, PRAN Edition, TRTT Voyage, Blog), per-menu lamp and OFF/RUNNING/SUCCESS/PARTIAL/FAILED state, visible steps, owner token field, and inline PRAN/route inputs.
- `api/command-center/scenarios.js`: added authenticated POST endpoint using the existing `COMMAND_CENTER_ACCESS_TOKEN` authorization contract.
- `lib/command-center/scenarios.js`: added scenario orchestration for Blogger feed fetch, source validation, draft preview, PRAN invoice/VAT calculations, route request validation, and explicit downstream integration gates.
- `tests/command-center-scenarios.test.js`: added tests for safe source URLs, feed fetch, Sheets receipt, invoice requirements, VAT, impossible route dates, publishing/WhatsApp/deploy gates and unknown scenario rejection.
- `docs/SCENARIO-CONTROL.md`: documents scenario steps and external side-effect policy.

## Verified CI evidence at commit 39fa815aa9c722482cba6a1aa5c42a1bdea784fb
- PASS — PR Asset & Syntax Validation run 48051689106.
- PASS — TRTT 24/7 Development Pipeline run 48051689140.
- PASS — GitHub Pages safe build run 48051689050; workflow result success.
- PASS — Documentation Build run 48051689037.
- TRTT Repository CI run 48051689175 was still IN_PROGRESS when this log was written; final result NOT YET VERIFIED.
- Earlier run 48051516834 exposed an impossible-date validation bug; the code was corrected and the subsequent PR Asset & Syntax Validation passed.

## Integration truth / explicit blockers
- Menu click now calls the authenticated server-side scenario endpoint; this is source code and CI evidence, not proof of deployed runtime.
- Blogger feeds are fetched from public HTTPS endpoints; live Blogger publishing is BLOCKED because direct publishing workflow is disabled and no verified publishing call is configured in this scenario engine.
- News scenario attempts to append a receipt to the existing Google audit Sheet. Sheet result is PASS only when Google OAuth and the audit spreadsheet are configured; otherwise it is BLOCKED.
- WhatsApp sending is NOT IMPLEMENTED / BLOCKED because no verified WhatsApp Business sender integration and recipient opt-in evidence were found.
- PRAN invoice and VAT calculations reuse the existing invoice core. Sending bills through WhatsApp is BLOCKED.
- TRTT Voyage route request validation is implemented; route optimization/provider lookup is not claimed. Vercel production deploy remains BLOCKED pending separately approved release.
- WhatsApp messaging to 1,200 users remains BLOCKED pending a verified Business API, recipient consent and campaign approval.
- The API requires `COMMAND_CENTER_ACCESS_TOKEN`; actual Vercel environment configuration and deployed endpoint smoke test are NOT TESTED.
- No production deployment, Blogger publishing, WhatsApp message, or bulk campaign was performed.

## Next executable task
After Owner review/merge, configure the existing Command Center access token in the actual deployment environment, run a live authenticated News feed scenario, verify the Google Sheet receipt, then implement and test the approved WhatsApp Business integration separately.
