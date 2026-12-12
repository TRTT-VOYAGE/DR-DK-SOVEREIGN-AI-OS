# T-48 — Runtime Callback Handler

**Registry key:** `runtime-callback-handler`  
**Phase:** 5 — AI Runtime  
**Execution mode:** deterministic CI contract verification  
**Owner approval:** required for any future runtime activation

## Purpose

Harden the private-runtime endpoint that receives asynchronous terminal results from the Agent Executor and forwards them to the authenticated ingress callback. The ingress Worker remains the authority for durable task/event/attempt state transitions.

## Callback contract

- Route: `POST /v1/executor/events/{event_id}/complete` or `/fail`.
- Authenticate with `Authorization: Bearer <hex-secret>` against `KING_AGENT_EXECUTOR_CALLBACK_SECRET`. The configured secret must contain at least 64 hexadecimal characters; comparison is constant-time.
- Require JSON and cap callback bodies at 16 KiB.
- Completion payload accepts exactly `task_id`, `attempt_number`, and `result_status`; failure accepts exactly `task_id`, `attempt_number`, and `error_code`.
- Validate the task ID, positive safe-integer attempt number, and bounded result/error code. Unknown fields and malformed values fail closed.
- Forward only the validated terminal payload to the ingress Service Binding using the separate `KING_RUNTIME_CALLBACK_SECRET`.
- Treat ingress as authoritative. A successful response must be valid JSON, match the requested event ID and attempt number, and report the matching terminal state or `duplicate_ignored`. A malformed, mismatched, non-success or unavailable ingress response returns a generic 502.
- Never expose credentials or rejected payload content in responses.

## Failure behavior

| Condition | Response |
|---|---:|
| Callback secret absent/malformed | 503 |
| Missing/wrong bearer credential | 401 |
| Non-JSON content | 415 |
| Invalid JSON | 400 |
| Body exceeds 16 KiB | 413 |
| Invalid payload shape/identity/result code | 422 |
| Ingress unavailable, rejects, or returns a mismatched receipt | 502 |
| Ingress confirms the matching terminal state or duplicate | 200 |

## Verification

The private-runtime contract suite uses synthetic credentials and in-process fake Service Bindings. It covers successful completion and failure forwarding, exact payload forwarding, missing/wrong credentials, missing configured secret, unknown/missing fields, malformed task/attempt/result values, content type, malformed JSON, body-size limit, invalid route, missing/rejecting ingress, mismatched receipts and idempotent duplicate receipts.

Run:

```sh
node --test tests/test_kings_trigger_private_runtime.mjs
node --check agent-bridge/private-runtime-worker.mjs
```

## Explicit limits

A passing test proves only deterministic handler behavior against local fixtures. It does not prove a deployed Cloudflare Worker, production secret configuration, live executor, live ingress, D1 durability, network security, or production callback availability. No production service, secret, D1 database, executor, or deployment is contacted or changed by this implementation.
