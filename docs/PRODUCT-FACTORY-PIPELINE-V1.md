# DR-DK Product Factory Pipeline v1

**Project:** DR-TRTT-OPS-001  
**System:** DR-DK SOVEREIGN AI OS  
**Status:** Local deterministic pipeline foundation; not a hosted autonomous agent service.

## Lifecycle

`Product brief → plan → scaffold → verify → package → release notes`

The first implementation supports three explicit product profiles:

- `static_web`: responsive static HTML starter.
- `content_site`: editorial/static HTML starter.
- `saas_blueprint`: architecture/readiness documentation only; not a running SaaS.

## Run locally

From the repository root:

```bash
python scripts/product_factory.py plan --brief examples/product-brief.static-web.json
python scripts/product_factory.py build --brief examples/product-brief.static-web.json
python scripts/product_factory.py verify --product builds/trtt-sample-utility
python scripts/product_factory.py package --product builds/trtt-sample-utility
```

The CLI creates local artifacts under `builds/` and `dist/`. It does not call external services or write to GitHub/GitLab.

## Job state and safety

States: `INTAKE`, `PLANNED`, `SCAFFOLDED`, `VERIFIED`, `PACKAGED`.

The brief validator rejects unknown product types, malformed versions, sensitive field names and common credential-shaped strings. Existing product output and package files are never overwritten. The pipeline has no network, secret, payment, publishing, Telegram or deployment capability.

## What this proves — and does not prove

This version proves deterministic local brief validation, planning, scaffold generation, structural verification and ZIP packaging. It does not generate arbitrary production software, run a backend, provision SaaS infrastructure, connect AI models, deploy products, publish Blogger drafts, accept payments or send Telegram messages.

A successful unit test is not a security audit or production release. Browser/device QA, accessibility, dependency/license review, threat modelling, data privacy, market validation and support readiness remain product-specific release gates.

## Next integrations

Only after this local pipeline is reviewed should separate adapters be proposed for isolated build runners, browser testing, provenance/license checks, GitHub feature-branch PR creation, GitLab mirroring and draft-first content packaging. Each adapter requires its own least-privilege contract and tests.
