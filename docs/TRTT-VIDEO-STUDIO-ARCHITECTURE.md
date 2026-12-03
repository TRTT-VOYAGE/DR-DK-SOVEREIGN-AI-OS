# TRTT Video Studio — Technical Architecture

**Workspace:** `products/trtt-video-studio/`  
**Architecture style:** Modular SaaS, asynchronous media pipeline, provider adapters  
**Status:** Proposed architecture; technology and vendor selections require prototype/load/cost validation

## 1. System boundaries

The DR-DK repository is the governed product-factory workspace and source-of-truth during development. The product runtime will later be promoted to its own repository after validation. Do not mix the SaaS runtime with DR-DK orchestration credentials or internal memory.

### Logical services

1. **Web application:** editor UI, project management, media library, review and billing views.
2. **API gateway / application API:** identity context, project metadata, authorization, upload intents and job submission.
3. **Media ingest:** validates uploads, extracts metadata, creates preview proxies and thumbnails.
4. **Project service:** stores timeline manifests, tracks, clips, text, subtitle cues and revisions.
5. **Render scheduler:** validates export requests, calculates resource estimates, enqueues jobs and tracks state.
6. **Render workers:** isolated FFmpeg-based workers; fetch scoped inputs, render outputs, report progress and release temporary files.
7. **AI orchestration:** provider adapters for transcription, speech, image/video generation and language tasks.
8. **Usage and billing:** append-only usage ledger, quotas, subscription entitlements and payment-provider adapters.
9. **Notification service:** email/in-app job completion and account events.
10. **Admin and support:** moderation, abuse reports, refunds and operational diagnostics with least privilege.

## 2. Reference stack (not yet locked)

| Concern | Candidate | Decision gate |
|---|---|---|
| Web UI | Next.js + TypeScript | Editor interaction prototype and accessibility |
| Timeline/editor primitives | Custom timeline + Remotion where suitable | License, rendering model, browser performance |
| API | FastAPI or TypeScript service | Team skill, throughput, validation |
| Relational data | PostgreSQL | Tenant isolation and migration tests |
| Auth | Supabase Auth or managed OIDC | Security, region, operational fit |
| Object storage | S3-compatible private buckets | Lifecycle, signed URLs, egress cost |
| Queue | Redis-backed queue or managed queue | Durability, retry, visibility and cost |
| Video processing | FFmpeg workers | Codec matrix, licensing, sandboxing |
| Deployment | Containerized workers + managed web/API | Regional availability, autoscaling and cost |
| Observability | OpenTelemetry-compatible metrics/logs/traces | Redaction and retention |

No vendor is selected or paid for by this architecture document.

## 3. Media and render pipeline

1. Client requests an upload intent for an authorized project.
2. API checks membership, quota, declared size and allowed media type.
3. Client uploads directly to a private object bucket using a short-lived signed URL.
4. Ingest worker verifies actual file signature, scans, probes metadata and creates safe proxies.
5. Project service stores asset metadata; original files remain private.
6. Editor saves a versioned JSON project manifest.
7. Export API validates manifest, output preset, rights attestation and usage quota.
8. Scheduler creates an idempotent job and reserves estimated usage.
9. Isolated worker downloads only authorized inputs, renders to temporary storage and reports progress.
10. Output is scanned, moved to private output storage and exposed via a short-lived signed URL.
11. Actual resource usage is reconciled to the ledger; failed reservations are released.
12. Expired temporary files are cleaned by lifecycle policies.

### 3.1 Browser-local prototype renderer (current development stage)

The current proof of concept includes a client-side WebM export adapter to validate the editor-to-render boundary before introducing hosted workers:

- Draw ordered Video A source clips onto a 1280×720 canvas and capture at 30 fps.
- Apply each clip's source in/out range and composite validated subtitle cues on the sequence timeline.
- Use the browser MediaRecorder API and a supported WebM codec; the export runs in real time.
- Keep source media in browser object URLs. No upload or server-side render job is created.
- Video B clips use independent timeline starts and source trims, and are composited as picture-in-picture overlays while Video A plays. Each overlay supports an editable sequence of normalized motion keyframes (timeline progress, X/Y position, width and opacity); adjacent keyframes are linearly interpolated during rendering. Legacy start/end transform fields remain the fallback for older project files. The browser Audio Track schedules imported audio buffers at user-defined timeline offsets, source trims and gain, and mixes them with Video A source audio into the MediaRecorder stream.
- Output remains WebM, rendered in real time. Video B audio is muted; keyframe curve editing, track-level automation, effects/transitions, MP4 encoding, deterministic frame-accurate rendering and background rendering are outside this prototype.
- Browser codec support and Bangla font shaping vary by device and must be manually tested against a media fixture matrix.

This is a local validation adapter, not the production render architecture. Production exports remain assigned to isolated FFmpeg workers behind the render scheduler described above. The browser renderer must not be used as evidence that cloud rendering, MP4 output or production export reliability is complete.

## 4. Project manifest principles

- Versioned JSON schema with explicit migration support.
- Stable IDs for projects, tracks, clips, assets, effects and subtitle cues.
- Timeline timebase defined in integer frames or rational time units; avoid floating-point drift.
- Store source in/out points separately from timeline placement.
- Record font family and fallback stack; bundle only fonts with compatible licenses.
- Preserve source asset references and transformations, not destructive edits.
- Include project revision and export provenance.
- Reject unknown or unsafe filter expressions; never pass user strings directly into shell commands.

## 5. Initial data model

- `users` and `workspaces`
- `workspace_memberships` and `roles`
- `projects` and `project_revisions`
- `media_assets` and `asset_variants`
- `timeline_tracks` and versioned `project_manifests`
- `render_jobs` and `render_outputs`
- `ai_jobs` and `provider_usage`
- `subscriptions`, `entitlements` and `usage_ledger`
- `payment_events` and `invoices`
- `audit_events`, `support_cases` and `consent_records`

Every tenant-owned row must have a workspace boundary and server-side authorization policy. Cross-tenant access tests are mandatory.

## 6. AI provider adapter contract

Each provider adapter must expose:
- capability discovery and supported input/output formats;
- request validation and consent requirements;
- estimated cost and quota reservation;
- idempotent submit/status/cancel operations where supported;
- normalized result metadata and provider job identifiers;
- usage reconciliation and failure classification;
- data retention/training terms and region metadata.

Never assume a provider supports Bangla, commercial usage, user-data exclusion or a particular resolution without current contractual and technical evidence. Provider credentials remain in a server-side secret manager.

## 7. Security and privacy controls

- Private-by-default object storage and expiring signed URLs.
- Workspace authorization on every API operation and background job.
- Short-lived least-privilege worker credentials.
- Sandboxed media processing; CPU, memory, duration and file-size limits.
- Malware/content scanning and safe codec/container allowlists.
- No shell interpolation of user-controlled values.
- Rate limits, abuse detection and per-tenant concurrency limits.
- Secrets never enter browser bundles, Git, logs, project manifests or memory.
- Consent and disclosure before third-party AI processing.
- Configurable retention, account export and deletion workflows.
- Audit events exclude raw media, credentials and sensitive prompt payloads.

## 8. Bangladesh and global readiness

- UTF-8/Unicode across database, APIs, captions and exports.
- Bangla font shaping tested in browser and rendered output.
- Locale-aware dates, numbers and BDT formatting.
- Mobile upload recovery and resumable transfers.
- Local payment adapters are optional modules; no provider is assumed approved.
- Regional storage, egress and data residency decisions based on verified availability and law review.

## 9. Operational model

- Separate web/API, ingest, render and AI worker pools.
- Queue backpressure and per-tenant fairness.
- Job cancellation, timeout, retry and dead-letter handling.
- Metrics: queue delay, render time, failure rate, cost/minute, storage, egress and provider errors.
- Alerts for spend, abuse, failed backups and elevated render failures.
- Staging before production; deploy by immutable image digest with rollback.

## 10. Architecture decision gates

Before locking stack or vendors:
1. Compare editor frameworks and licensing.
2. Benchmark FFmpeg render profiles on representative 1080p/4K samples.
3. Validate Bangla subtitle/font rendering with human-reviewed fixtures.
4. Compare AI provider terms, Bangla quality, latency, price and data handling.
5. Model cost per exported minute and per generated clip.
6. Test tenant isolation and worker sandbox boundaries.
7. Confirm payment provider onboarding and sandbox access.

## 11. Not implemented / not verified

This architecture is a proposal. It does not mean PostgreSQL, Supabase, S3, Redis, FFmpeg workers, AI providers, payment gateways, GPU capacity, production hosting or observability are provisioned. No production service or external account has been created.


## 10. Browser prototype: overlays, transitions and effects

The local proof of concept now models each Video B clip with an independent timeline start, source trim, normalized X/Y position, width and opacity. Start/end transform values are interpolated over the overlay's trimmed duration to provide basic motion keyframes. Overlay timing is validated against the Video A sequence duration. Video B source audio remains muted.

Video A clips support fade-in and fade-out opacity ramps and four visual presets (none, monochrome, warm, cool) during local canvas rendering. These are prototype-level effects, not a production non-linear transition graph. No cross-dissolve, keyframe curve editor, arbitrary effect stack, GPU acceleration or deterministic frame-accurate render is claimed. Browser codec and real-time capture limitations remain.


## 2026-12-03 — Multi-keyframe overlay motion increment

The browser prototype now exposes a keyframe editor for each Video B overlay. A clip can hold multiple normalized keyframes; each keyframe stores progress (0–100%), X/Y position, width and opacity. The renderer interpolates between neighboring keyframes. Project JSON advances to version 3 and stores up to 100 keyframes per clip on load; versions 1 and 2 remain accepted, and legacy start/end transform values remain the fallback when no keyframe array exists. This remains linear interpolation with no bezier/curve editor, easing controls, frame-accurate timeline, or manual browser QA claim.


## 2026-12-03 — Keyframe easing extension

The local Video B overlay editor now supports per-segment easing values (linear, ease-in, ease-out, ease-in-out). Easing is stored on the source keyframe and shapes interpolation toward the following keyframe; new keyframes default to linear. Import normalization accepts only the four known values and falls back to linear for missing or unknown values. This is prototype-level motion interpolation only; it does not introduce a frame-accurate timebase, curve graph, deterministic rendering or production render-worker capability.


## 2026-12-03 — Browser-native MP4 export capability gate

The local prototype now exposes separate WebM and MP4 export actions through one shared render path. MP4 selection is restricted to MediaRecorder.isTypeSupported() candidates with an explicit video/mp4 MIME type. If the browser exposes no supported MP4 recorder type, the export is blocked with a clear message; it must never fall back to WebM while assigning an .mp4 filename. The Blob MIME type comes from the selected recorder MIME type.

This is a constrained browser-native capability, not a universal MP4 encoder. Browser/OS support, H.264/AAC availability, output compatibility, actual MP4 playback and mobile behavior remain NOT TESTED. Cross-browser MP4 coverage still requires a separately validated WebCodecs/muxer or isolated FFmpeg worker path. No external encoder, vendor, cloud service or paid resource was provisioned.


## 2026-12-03 — Video Studio MP4 handler syntax regression repair

- Latest PR Product Factory CI run 47103856247 failed only in Video Studio subtest 13: inline JavaScript syntax parsing; the other 22 Video Studio subtests passed (22 PASS, 1 FAIL). The full Python suite passed 103 tests with 1 skipped, governance schema validation passed, and Issue Radar tests passed 5/5.
- Root cause confirmed from workflow logs and branch read-back: a literal backslash-n sequence had been inserted between the WebM and MP4 click-handler registrations, producing JavaScript SyntaxError "Invalid or unexpected token". This was a source syntax defect, not an MP4 codec/runtime result.
- Fixed the handler separator to a real newline, aligned the prototype header and README wording with the constrained native MP4 capability gate, and updated the regression assertion to state that universal MP4 export is not provided.
- Changed files: products/trtt-video-studio/prototype/index.html; products/trtt-video-studio/tests/test-prototype.mjs; products/trtt-video-studio/README.md.
- Fix commits: 3e5ce9a8898171bf254d0fd788b192eded639cb7; fc180f4862fab59b76d3d892ec3d55f7a2b46dda; b26845a4e724e630c2ec93f994c70ae59f01ca46.
- Post-fix Product Factory CI, final branch-head read-back and real-browser/real-media export QA are pending. Do not mark the fix PASS until a fresh CI run confirms it.
- PR #253 remains OPEN and unmerged. No deployment, paid provider, external encoder or secret provisioning performed; owner retains merge authority.


## 2026-12-03 — MP4 export architecture decision record (investigation stage)

**Decision status: preferred browser-side candidate selected for a controlled engineering spike; not implemented or validated yet.**

### Why the current path is insufficient
The existing prototype sends both WebM and its constrained MP4 option through one real-time `MediaRecorder` canvas/audio stream. `MediaRecorder.isTypeSupported()` is only a capability declaration; it does not prove that a complete export is valid, playable, correctly synchronized, or compatible with target phones. The current MP4 path remains experimental and its actual output is **NOT TESTED**.

### Candidate browser pipeline
- Use **Mediabunny** as the MP4 container/muxing and media-source layer, subject to dependency, license, bundle-size and browser validation.
- Feed the composed editor canvas to a `CanvasSource` configured for AVC/H.264, with explicit frame timestamps and durations. Do not rely on a live `captureStream()` recording clock for the MP4 path.
- Build one timeline-aligned mixed audio buffer from source-video audio and external audio clips using an offline audio mix. Feed that buffer to an `AudioBufferSource` configured for AAC.
- Create an `Output` using `Mp4OutputFormat`; finalize it before exposing a download. Verify actual output bytes and MIME/container metadata rather than trusting the filename.
- Run a preflight using WebCodecs/Mediabunny encoder capability checks for the exact dimensions, frame rate, AVC profile and AAC configuration. If either required encoder is unavailable, fail closed with a clear message; do not silently substitute WebM or a different audio codec.

### Required fallback
WebCodecs is not a universal browser baseline, and AAC encoding availability has known platform gaps. A production-ready path therefore needs an isolated, resource-limited FFmpeg render worker behind a job API for unsupported devices and longer/heavier projects. That worker is an architectural target only: no worker, cloud account, paid service, upload endpoint, secret or deployment is provisioned.

### Frame/audio correctness requirements
- Establish an integer frame timebase and explicit frame count from the project duration.
- Render frame N at timestamp N / FPS; await source seek/decode readiness before adding the frame. Never let a throttled animation loop define export timestamps.
- Build audio on the same project time origin, preserve source trims and timeline offsets, mix gain deterministically, and pad/trim to the declared export duration.
- Close every VideoFrame/AudioData and release temporary media resources on success, cancellation and error.
- Report progress, cancellation and encoder errors. Bound memory; prefer streaming/file-backed output over holding large exports entirely in RAM where supported.

### Acceptance gates before calling MP4 implemented
1. Unit tests for frame timestamps, clip boundaries, audio offsets/trims/gain, duration reconciliation and cancellation.
2. Browser capability tests for AVC and AAC using the exact requested configurations.
3. Export real video and audio fixtures; inspect MP4 container, track codecs, dimensions, frame rate, duration and audio sample rate/channels with an independent media probe.
4. Open and play the produced file in browser and representative Android/iOS players; verify audible audio and A/V sync at beginning, middle and end.
5. Test Bengali text with conjuncts, kar/phalā, reph, ya-phala, punctuation and line wrapping in both preview and exported frames.
6. Record device/browser/version, codec configurations, file hashes, probe output and observed defects. Until then, real-media and real-device QA stays **NOT TESTED**.

### Evidence basis and constraints
Mediabunny's current documentation demonstrates MP4 output using `Mp4OutputFormat`, `CanvasSource`, and `AudioBufferSource`, and exposes encoder capability checks. MDN documents that WebCodecs encodes chunks but does not mux them into MP4, and that codec support varies by browser/device; AAC encoding has notable compatibility gaps. This supports a candidate architecture, not proof of working TRTT export. Review H.264 licensing implications and Mediabunny's MPL-2.0 obligations before shipping.

**Current decision:** implement this as a separate MP4 engine adapter and test harness; keep the existing WebM renderer intact. Do not merge the two paths into one opaque recorder function.
