# DR-DK Sovereign Cloud Memory — Owner Console

A static, mobile-first owner control panel for the existing Supabase-backed memory API.

## Console URL and GitHub Pages deployment

The intended project-site URL is:

`https://trtt-voyage.github.io/DR-DK-SOVEREIGN-AI-OS/apps/sovereign-cloud-memory/`

This URL is **not live until GitHub Pages is enabled for this repository and the Pages deployment workflow succeeds**. The repository Pages workflow now watches this app directory so a merge to `main` triggers publication.

## Security model

- Only the exact owner identity `engrtaher2017@gmail.com` is accepted by the UI.
- Supabase email OTP/magic-link login uses `shouldCreateUser: false`; this app never signs users up.
- The deployed `owner-cloud-memory` Edge Function independently verifies the JWT and private owner allowlist.
- Browser memory operations go through `supabase.functions.invoke()`; the private `memory` schema is never accessed directly.
- Only the Supabase publishable key is present in browser code. Service-role credentials must remain in Supabase Edge Function secrets.
- The app does not import ChatGPT history and is separate from built-in ChatGPT Memory.
- Records are archived, not deleted. Writes and archives are versioned/audited by the backend.

## Configure Supabase Auth before sign-in

After Pages is enabled and the site is deployed:

1. Open [Supabase Authentication URL Configuration](https://supabase.com/dashboard/project/iqmnjkjswzwovuastvet/auth/url-configuration).
2. Set **Site URL** to `https://trtt-voyage.github.io`.
3. Add this exact URL to **Redirect URLs**: `https://trtt-voyage.github.io/DR-DK-SOVEREIGN-AI-OS/apps/sovereign-cloud-memory/`.
4. Confirm the owner Auth user exists and has a verified email matching the configured owner allowlist.
5. Keep the Edge Function `owner-cloud-memory` JWT verification enabled.

The app displays its current origin in **Security & Status**. A sign-in request will not auto-create a missing account.

## Local preview

Because the app uses browser ES modules, serve this directory with a local static server, for example:

```bash
python3 -m http.server 4173
```

Open `http://localhost:4173` and add that origin to Supabase Auth Redirect URLs for local authentication testing.

## Tests

Run the contract tests with Node.js 20 or later:

```bash
node --test memory-client.test.mjs
```

## Current verification boundary

The source includes automated unit tests for owner-email gating, JSON parsing, action mapping, and Edge Function response handling. A real authenticated end-to-end request still requires the deployed console, the allowed redirect URL, and an owner browser session. Do not mark the API connected until the console receives a successful authenticated response.
