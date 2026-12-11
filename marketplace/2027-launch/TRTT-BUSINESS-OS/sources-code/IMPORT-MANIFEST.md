# Actual source-code sample import

Actual source/specification files copied from pinned TRTT-VOYAGE ERP repositories. Complete upstream repositories are linked as pinned Git submodules in ../sources/.

| Repository | Pinned upstream commit | Included files |
|---|---|---|
| erp-pdf-invoice | 7378df515daf934a8249664a50e1da9ed8f9c3ba | wp-erp-pdf.php; includes/class-pdf-invoicer.php |
| erp-api | d86b3fd4f62d66dbee087a653a6e73b912e0c7c4 | LICENSE; docs.apib |
| employee-switching | ed515b7988bf30ff059ecdb7c778432632a9a0e0 | employee-switching.php; LICENSE |
| erp-utils | 47574d25569439865d21d59fbe2e18fc70a6a41d | extensions.json; LICENSE |

## Additional source intake

- **wp-erp** — linked as a pinned source submodule at commit `71cf5c206c1beaf15014ffd13eb8f4b0464f4e2c`. Its `.env` and `.env.example` have identical Git blob hashes, so the tracked file currently matches the example template rather than a distinct credential-bearing file. The repository's Composer metadata declares GPL-3.0. This is a source link, not a vendored copy. Secret scanning and dependency/runtime tests remain NOT TESTED.
- **seeder** — remains source-linked only; neither the fork nor its upstream repository exposes a clear license declaration. Do not copy, bundle, or commercially redistribute until rights are confirmed in writing or an authoritative license is added.
- **erp-cleaner** — remains source-linked only; neither the fork nor its upstream repository exposes a clear license declaration. Its activation behavior is documented to delete WP ERP-created tables, roles, and options. Do not bundle or enable on a live site until licensing, destructive behavior, backup/restore, and isolated tests are reviewed.

These are real selected source files, not complete vendored checkouts. Preserve upstream notices and comply with each repository's license. PHP lint, Composer, dependency/security scans, WordPress integration and runtime tests are NOT TESTED; production readiness is NOT VERIFIED.
