# DR-DK Project Spawner — MVP v0.1.0

**Project:** DR-TRTT-OPS-001  
**Parent system:** DR-DK SOVEREIGN AI OS  
**Product:** Local-first governed project starter generator  
**Status:** Source implementation submitted for review; browser execution NOT TESTED.

## Purpose

Convert a short product idea into three reusable artefacts:
1. A Markdown project brief with a narrow MVP scope and explicit non-goals.
2. A machine-readable capability contract with safe default permissions.
3. An acceptance checklist covering product, engineering and governance.

## User flow

1. Open `apps/workspaces/core-os/project-spawner/index.html` in a modern browser.
2. Enter a project name and intended outcome.
3. Choose product type, audience, data boundary and initial risk tier.
4. Generate the pack locally in the browser.
5. Copy outputs or download the Markdown and JSON files.
6. Review and adapt the pack before creating a repository or requesting enrollment.

## Safety and data handling

- Static HTML/CSS/JavaScript; no build step and no third-party dependency.
- No network calls, telemetry, account login, model API or secret handling.
- Inputs are held in page memory only; refresh/reset clears the form.
- Generated contracts default to `inspect` and `dry_run`.
- Repository creation, enrollment, cross-repository writes, deployment and publication are not implemented.
- High-risk or sensitive-data choices add explicit review gates; this is a planning aid, not a substitute for expert review.

## File map

- `apps/workspaces/core-os/project-spawner/index.html` — standalone responsive MVP.
- `schemas/project-capability-contract.schema.json` — contract validation schema.
- `docs/PROJECT-SPAWNER-MVP.md` — scope, operation and verification boundary.

## Verification

Source-level review: the app uses local DOM events, Blob downloads and the Clipboard API only. No external scripts, fonts, endpoints or storage are referenced. Browser runtime, mobile device, accessibility audit, automated tests and generated JSON schema validation are **NOT TESTED** in this build session.

## Next gate

Review the PR, run the manual checklist on desktop and Android Chrome, validate a generated contract against the schema, and only then consider a separate PR for OS registry enrollment. This PR does not enroll the Spawner as an autonomous engine.
