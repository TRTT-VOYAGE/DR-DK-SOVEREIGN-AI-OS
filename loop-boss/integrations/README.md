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


## Six operating-hub hand-offs

The [six-hub topology](../architecture/six-hub-system-map.json) defines the documented routing relationships among Factory / LOOP BOSS, Governance, CRM Product, Discovery, Publishing and Presentation.

- Governance → Factory: policy and Owner-authorization references.
- Discovery → Factory: public candidate metadata with graph provenance; canonical identity recorded as `TRTT-VOYAGE/GitHub-SEO-Spider-Web-`; task-specific authorization and GUP preflight remain required.
- Factory → CRM / Publishing / Presentation: one bounded, authorized task envelope at a time.
- Each product hub → Factory: PR URL, exact head SHA, check/review state and merge evidence only when GitHub confirms it.
- Product hubs do not exchange customer, editorial or application data directly under this contract.

These are documentation-level hand-offs. No live transport, API, shared database, event bus or cross-repository dispatcher is implemented or claimed.


## Supporting repository layer

The six-hub map lists five public supporting-repository candidates. Their repository existence was checked, but their source contents, licence, ownership details and technical fit have not been inspected. Their proposed edges are candidate hand-offs only; no live integration, dispatch, shared data or write permission is implied. The `TRTT-Repo-Standards` candidate returned 404 and is excluded pending canonical-name/access verification.
