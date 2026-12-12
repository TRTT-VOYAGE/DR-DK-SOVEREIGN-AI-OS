# Snapshot and Security Notes

The source tree contained local environment files with identical blob content. That content included local database settings and weak development defaults (including sample admin/database passwords). To avoid propagating unsafe defaults:
- The source .env file is not included.
- The source .env.example is replaced by a placeholder-only template.
- tests/pw/.env.example is excluded.
- tests/_data/dump.sql is excluded because it is a database fixture, not application source, and has not been reviewed for personal or sensitive data.

All other source-tree blobs from the pinned commit are retained. The source tree was not truncated during inventory. This snapshot is intentionally not byte-for-byte identical because of the exclusions and sanitized environment template.
