# UUID v4 Identifier Forge

A standalone, browser-local UUID v4 generator imported from the first-party DR-DK SaaS tools repository.

## Features
- Generate 1–50 UUID v4 identifiers per batch
- Standard lowercase, uppercase, compact hexadecimal, and TRTT-prefixed UUID display formats
- Copy or download the generated batch as a text file
- Uses the browser Web Crypto API `crypto.randomUUID()`; no package installation or server is required

## Safety and limitations
- UUIDs are identifiers, **not passwords, API keys, access tokens, or substitutes for a secret manager**. The TRTT prefix is a display prefix and adds no cryptographic strength.
- Secure generation requires a modern browser with Web Crypto support in a secure context (HTTPS or localhost).
- Generated identifiers stay in page memory unless the user explicitly copies or downloads them.
- No network requests, analytics, cookies, external libraries, or server storage are used by this page.
- Copy requires browser clipboard permission. Download uses a browser-generated local text file.

## Status
The page is included as a reusable OS-AI resource. It is not registered or automatically launched by an OS-AI runtime. Runtime activation is **NOT TESTED**.
