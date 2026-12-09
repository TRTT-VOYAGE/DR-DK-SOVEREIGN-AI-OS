# DR-DK Sovereign Cloud Memory — Owner Console

A static, mobile-first owner control panel for the existing Supabase-backed memory API.

## Security model

- Only the exact owner identity `engrtaher2017@gmail.com` is accepted by the UI.
- Supabase email OTP/magic-link login uses `shouldCreateUser: false`; this app never signs users up.
- The deployed `owner-cloud-memory` Edge Function independently verifies the JWT and private owner allowlist.
- Browser memory operations go through `supabase.functions.invoke()`; the private `memory` schema is never accessed directly.
- Only the Supabase publishable key is present in browser code. Service-role credentials must remain in Supabase Edge Function secrets.
- The app does not import ChatGPT history and is separate from built-in ChatGPT Memory.
- Records are archived, not deleted. Writes and archives are versioned/audited by the backend.

## Configure Supabase Auth before sign-in

1. Host this directory over HTTPS (or localhost during development).
2. Open Supabase Dashboard → Authentication → URL Configuration.
3. Set **Site URL** to the deployed app origin.
4. Add the exact app origin (and any required callback path) to **Redirect URLs**.
5. Confirm the owner Auth user exists and has a verified email matching the configured owner allowlist.
6. Keep the Edge Function `owner-cloud-memory` JWT verification enabled.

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

The source includes automated unit tests for owner-email gating, JSON parsing, action mapping, and Edge Function response handling. A real authenticated end-to-end request still requires a verified owner Auth session and an allowed redirect origin. Do not mark the API connected until the console receives a successful authenticated response.
