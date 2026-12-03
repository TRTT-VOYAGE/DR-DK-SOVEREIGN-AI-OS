# TRTT World Racing — OS-AI product workspace

**Workspace:** `products/trtt-world-racing/` in DR-DK SOVEREIGN AI OS  
**Product repository after promotion:** `TRTT-VOYAGE/TRTT-WORLD-RACING`  
**Release:** SaaS foundation 0.1.0 · **Status:** implementation in progress

## Purpose and ownership boundary

OS-AI is the governed factory workspace for this build. The dedicated Racing repository remains the canonical product repository after a reviewed promotion PR. This workspace is an isolated build copy and staging area, not a permanent monorepo migration. Unrelated projects remain paused.

## Included in this first SaaS foundation

- Existing TRTT World Racing browser game and installable PWA shell, copied from the verified Racing main branch.
- Driver account registration and sign-in using server-side scrypt password hashes and signed, expiring session tokens.
- Authenticated cloud save backup and explicit restore.
- Global community leaderboard with bounded submissions.
- PostgreSQL/PostgREST schema, server-side data adapter, local Node HTTP host, and zero-dependency API tests.
- Browser session token held in sessionStorage; local game progress remains device-local until the driver chooses cloud backup.
- No payment flow, real-time multiplayer, chat, telemetry, advertising, or paid dependency.

## Architecture

- `index.html`, `app.js`, `styles.css`, `pwa.js`, `sw.js`: original Racing product UI/game/PWA foundation.
- `cloud.js`, `cloud.css`: account, cloud save and community leaderboard UI.
- `api/server.mjs`: request validation, password hashing, signed tokens, rate limiting and API routes.
- `database/schema.sql`: Postgres tables and server-role-only access boundary.
- `server.mjs`: Node 20 static + API development host.
- `tests/api.test.mjs`: dependency-free API tests.
- `.env.example`: secret names only; never put real credentials in the repository.

## Public static preview

The OS-AI GitHub Pages site can host a static playable preview at `https://trtt-voyage.github.io/DR-DK-SOVEREIGN-AI-OS/racing/` after the owner merges the preview-workflow PR and manually runs **Deploy TRTT Racing Static Preview** in GitHub Actions. The workflow is manual-only; merging it does not deploy automatically. A later run of the separate OS-AI dashboard auto-deploy workflow may replace the Pages artifact, so rerun the Racing preview workflow after any such dashboard deployment until both deployment paths are consolidated. The preview includes local racing and device-local progress. Driver login, cloud save and the online leaderboard remain disabled until a separately hosted API and database are configured. No production backend or credentials are included in the Pages artifact.

## Run locally

1. Use Node.js 20 or later.
2. Create a Postgres database and apply `database/schema.sql` using a privileged migration role.
3. Configure server-side `DATABASE_REST_URL`, `DATABASE_SERVICE_ROLE_KEY`, and `AUTH_TOKEN_SECRET` in the host's secret store. Never expose the service-role key to browser code.
4. Install no packages; all runtime code uses Node built-ins and browser APIs.
5. Run `npm test`, `npm run check`, then `npm start`.
6. Open `http://127.0.0.1:4173`.

## Important limitations / release gates

- The API uses a PostgREST-compatible PostgreSQL endpoint. Database provisioning and secret configuration are not performed by this source PR.
- Community scores are player-submitted, bounded and rate-limited but **not anti-cheat verified**; do not describe them as authoritative competitive results.
- In-memory rate limiting is best-effort and resets with serverless/process restarts. Production requires a shared rate limiter, stronger abuse controls and monitoring.
- JWT revocation, email verification, password reset, account deletion/export workflows, privacy/terms pages, backups/restore drills and support operations are not yet implemented.
- Cloud save restore overwrites the current device save after a confirmation prompt. Drivers should back up before restoring.
- The PWA shell is cached, but authenticated cloud actions require a network connection.
- No real browser/Android device QA, external database integration, production deployment, load test, penetration test or accessibility audit has been performed in this workspace build.

## Product scope decisions

Included now: Driver Login, Cloud Save and Global Online Leaderboard (community / unverified).
Deferred: real-time multiplayer and payments. These require separate technical, security, cost and owner approval.

## Promotion rule

Do not copy this workspace to the Racing repository until the CI suite passes, source files are read back, database/security review is complete, and owner-visible limitations are documented. Promotion must be one cohesive feature branch PR. Never merge or revert on behalf of the owner.

## Container deployment

A minimal Node 20 container definition is included. Build and run with a managed container host that supports environment secrets:

```sh
docker build -t trtt-world-racing .
docker run --rm -p 4173:4173 \
  -e DATABASE_REST_URL \
  -e DATABASE_SERVICE_ROLE_KEY \
  -e AUTH_TOKEN_SECRET \
  trtt-world-racing
```

The service binds to `0.0.0.0` by default for container platforms; set `HOST=127.0.0.1` for local-only binding. `GET /api/health` is a readiness check and returns HTTP 503 when the PostgREST database cannot be reached. Configure the platform health probe to use this route. Apply `database/schema.sql` before starting the service and store secret values only in the host's secret manager.

This adds a container-ready packaging path, not a live deployment. No cloud account, database, DNS, production secrets or hosting resources are provisioned by this repository change.


## Personal race records and recent history

The driver profile now summarizes completed local sessions with total races, total distance, fastest run, cleanest run, and the five most recent results. The summary is derived from the existing local browser save; it adds no account fields, network calls, or tracking.

Race history remains device-local in browser storage. It is not synchronized to the cloud account in this workspace build, and clearing local game data removes it. Cloud account, database, production hosting, and device QA remain separate release gates.
