# Integrations — Part 10

Each proposed interface specifies producer, consumer, purpose, direction, transport, payload schema, data classification, authentication boundary, rate limits, idempotency, timeout/retry, failure handling, owner and test evidence.

## DIAMOND KING ASSISTANT ↔ LOOP BOSS ↔ TRTT LOOP

The [Assistant bridge contract](./diamond-king-assistant-bridge.json) defines the logical hand-off:
1. DIAMOND KING ASSISTANT prepares one bounded, Owner-authorized task envelope.
2. LOOP BOSS validates authorization, target, exclusions, duplication and scope; it owns routing and STOP/HOLD.
3. TRTT LOOP executes CONNECT → PLAN → BUILD → CHECK → VERIFY → REPORT → REPEAT within that accepted envelope.
4. Results and evidence return through LOOP BOSS to DIAMOND KING ASSISTANT, which reports to ABU TAHER.

The `♾️` trigger starts one bounded user-invoked session only. It does not grant permission, start background work or authorize unlimited repetition.

Default status is PROPOSED until both sides' contracts and reproducible integration tests exist. The bridge is currently **CONTRACT ONLY — NOT RUNTIME CONNECTED**. No live transport, automatic dispatch or end-to-end runtime is claimed. Never include secret values. A hyperlink or graph edge does not prove a live API, shared database, event bus or runtime integration.
