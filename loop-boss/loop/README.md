# LOOP — Part 06

Coordinate `SPIDER WEB CONNECT → GUP CHILD PR → LOOP → CHECK → BUILD → VERIFY → REPEAT`.

Each transition records prior/next state, responsible part, timestamp, input/output reference and reason. Retries are bounded and idempotent. Stop on missing authority, scope drift, duplicate, stale head, conflict, failed required check, privacy/provenance concern or Owner-only action.

One trigger starts one bounded session; it does not create an always-on agent.
