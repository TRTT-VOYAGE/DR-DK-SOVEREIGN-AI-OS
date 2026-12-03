# TRTT Video Studio — Implementation Blueprint

**Product promise:** TRTT Video Studio — BORN FOR BENGALI. BUILT FOR THE WORLD.  
**Product posture:** Bangladesh-first, Bengali-first, phone-first, privacy-conscious, professional-capable.  
**Document status:** Engineering blueprint / target architecture. This document describes intended design and acceptance gates; it does not claim that unimplemented capabilities exist.  
**Owner authority:** Abu Taher / DIAMOND RAJA.  
**Current delivery boundary:** Browser-local editor prototype and isolated MP4-engine spike. Production SaaS, editor-integrated MP4 export, AI services and deployment are not complete.

## 1. Product outcome and non-negotiable principles

TRTT Video Studio is an original product, not a CapCut clone. It must make Bengali video creation reliable for everyday people while allowing creators to grow into professional editing workflows.

The product must optimize for:
1. Correct Bengali shaping and readable captions across supported fonts, Android devices and export paths.
2. Natural Bengali voice workflows, with pronunciation quality measured by native speakers rather than assumed from a model demo.
3. A phone-first creation path with very few decisions for a first-time creator.
4. A professional timeline for users who need multiple tracks, trims, overlays, keyframes, audio controls and repeatable projects.
5. Predictable exports: valid containers, known codecs, correct duration, audible audio, controlled synchronization and tested playback.
6. Low-bandwidth and lower-spec device resilience, including graceful capability detection and clear failure messages.
7. User control over media: no external upload unless the user explicitly chooses a clearly disclosed cloud feature.

A feature is not complete because its button exists or its code compiles.

### 1.1 Release evidence vocabulary

- **PASS:** The named test or acceptance check ran on the named revision and passed.
- **FAIL:** The check ran and failed.
- **NOT TESTED:** The required test has not been run.
- **NOT VERIFIED:** Evidence is incomplete, stale, unavailable or not tied to the exact candidate revision.
- **BLOCKED:** A prerequisite, permission, service, device or failed gate prevents release.
- **DEFERRED:** Intentionally outside the current release scope.

Never convert NOT TESTED or NOT VERIFIED into PASS. CI is necessary but does not replace browser, device, media and human-language QA.

## 2. Product surfaces and system boundaries

The target product is divided into seven independently testable capability areas.

| Capability | Responsibility | Release evidence |
|---|---|---|
| Professional Video Editor | Project, assets, timeline, tracks, trim, overlays, captions, keyframes, undo/redo | Interaction, state, accessibility and regression tests |
| Advanced Render Engine | Decode, timestamp scheduling, composition, audio mix, encode, mux and validation | Real fixture exports and independent media inspection |
| Bengali Language Engine | Text normalization, segmentation, shaping-safe layout, caption timing and fonts | Native-speaker review and device screenshots |
| AI Video Studio | Script/storyboard assistance and optional generation adapters | Quality, consent, provenance, cost and safety evaluation |
| Bengali Voice Studio | TTS, pronunciation controls, voice preview and alignment | Native-speaker listening tests and pronunciation scorecards |
| Creator Business Platform | Templates, reusable brand assets, project sharing and creator workflows | Permission, ownership, abuse and usability tests |
| SaaS Infrastructure | Identity, storage, jobs, billing, telemetry, support and operations | Security, reliability, privacy and operational readiness |

The editor and render engine must remain usable without AI services. AI is optional, not a dependency for basic editing or export.

### 2.1 Runtime tiers

**Tier A — Local-first browser editor**
- Media is selected by the user and held locally.
- Project files store edit decisions and media references, not embedded source media by default.
- Local preview and supported local export work without an account.
- Unsupported codecs fail with a clear explanation; never fake an extension or silently substitute a different output format.

**Tier B — Optional cloud-assisted services**
- Explicit opt-in before media leaves the device.
- Upload purpose, retention, region, provider, processing state and deletion path are disclosed.
- Signed, short-lived upload/download authorization; no public buckets.
- Job cancellation, retry policy, idempotency and deletion propagation are required.

**Tier C — Production SaaS**
- Identity, workspaces, storage quotas, billing, support and observability.
- Tenant isolation and authorization are enforced server-side.
- No client-side role or ownership value is trusted.

## 3. Target architecture and module contracts

Keep modules small, typed, independently testable and replaceable. The browser prototype may use plain modules; production implementation should use a maintainable typed codebase with explicit boundaries.

### 3.1 Application shell

Responsibilities:
- Navigation, onboarding, project list, editor shell and responsive layouts.
- Capability detection before offering actions.
- Accessible keyboard and touch interactions.
- Localization and language selection.
- Error boundaries and user-visible recovery guidance.

Must not own codec implementation, mutate render-engine internals or send media to providers without a separate consent flow.

### 3.2 Project domain

Core entities:
- **Project:** id, schemaVersion, title, frameSize, frameRate, duration, language, createdAt, updatedAt.
- **Asset:** id, kind, source metadata, duration, dimensions, codec metadata and local/cloud locator.
- **Track:** id, kind, order, mute, solo, gain and visibility.
- **Clip:** id, assetId, trackId, timelineStart, sourceIn, sourceOut, playbackRate, transform and effects.
- **CaptionCue:** id, start, end, text, language, style and speaker metadata.
- **Keyframe:** timestamp plus typed transform/audio/effect values and interpolation mode.
- **RenderProfile:** container, video codec, audio codec, dimensions, frame rate, bitrate and compatibility target.

Contracts:
- Schema versions are explicit and migrated by pure functions.
- Unknown versions fail closed with a recoverable message.
- Imported project JSON is size-limited, schema-validated and normalized before state mutation.
- IDs are unique; references must resolve or be marked missing.
- Numeric values must be finite and within documented bounds.
- Project loading is atomic: invalid input must not partially replace the active project.
- Undo/redo uses bounded command history or immutable snapshots, not arbitrary DOM reconstruction.

### 3.3 Asset and media adapter

Responsibilities:
- Import local files and inspect metadata.
- Manage object URLs and resource cleanup.
- Decode media through capability-aware adapters.
- Track decode errors and missing media.
- Never assume a file extension proves its actual container or codec.

Required behavior:
- Bound concurrent decoders and memory-heavy operations.
- Release media elements, object URLs, ImageBitmaps, AudioBuffers and decoder resources when no longer referenced.
- Handle unsupported, corrupt, zero-duration, variable-frame-rate and partially decodable media.
- Avoid decoding every asset eagerly.
- Keep source media separate from project edit decisions.

### 3.4 Timeline and composition model

The timeline is the single source of truth for time. Preview and export must consume the same composition model.

For each output timestamp:
1. Resolve active clips on each track.
2. Map timeline time to source time using source in/out and playback rate.
3. Resolve transforms, keyframes, effects and opacity.
4. Resolve caption cues and style.
5. Resolve audio sources, trims, gain, mute/solo and fades.
6. Produce a deterministic composition description.

Preview may be approximate under device constraints, but export must use explicit timestamps and deterministic rules. Never derive export timing from a live preview clock.

### 3.5 Render engine

The render engine has five separate layers:

1. **Scheduler:** Generates monotonic output timestamps and exact frame durations, including the final partial frame.
2. **Decoder:** Seeks or decodes source media for the requested source timestamp and reports the actual presentation timestamp.
3. **Compositor:** Draws Video A, Video B, image overlays, captions and effects to a known output surface.
4. **Audio mixer:** Produces a timeline-aligned mix with explicit trims, offsets, gain, mute/solo and fades.
5. **Encoder/muxer:** Encodes supported tracks, muxes the requested container and validates the finished file.

Every layer exposes cancellation, progress, typed errors and resource cleanup. The renderer must have bounded concurrency and memory budgets. Large exports must not require one unbounded in-memory buffer.

#### MP4 requirements

- MP4 container validation is separate from checking a filename or MIME label.
- Verify video and audio tracks independently.
- Verify expected codec, dimensions, frame rate, duration and audio sample rate.
- Inspect timestamps for monotonicity and gaps.
- Decode the finished file independently and test playback.
- Verify audible audio and A/V synchronization with fixtures containing known markers.
- Fail closed when the requested codec is unavailable.
- Never rename WebM to .mp4, silently omit audio or report success for a partial file.
- A 30-second in-memory spike is a prototype constraint, not a production export architecture.
- WebCodecs availability does not itself provide MP4 muxing.
- Browser codec support and patent/licensing obligations require a documented review before production release.

#### Decoder timing requirements

- The browser seeked event and readyState are signals, not proof of frame-accurate seeking.
- Where available, use frame callbacks or explicit decoded-frame timestamps to confirm the presented frame.
- Handle keyframe seek behavior, variable-frame-rate sources, decoder latency and seek cancellation.
- Define timestamp tolerance per render profile and test it with real media fixtures.
- Do not claim deterministic source-frame rendering until the browser/device matrix proves it.

### 3.6 Bengali language engine

The language engine is not merely a caption text box. It includes:
- Unicode normalization policy that preserves intended text.
- Bengali grapheme-aware segmentation and line breaking.
- Correct rendering of conjuncts, kar, phala, reph, punctuation and mixed Bengali/Latin text.
- Font selection and fallback verification.
- Safe-area and mobile subtitle layout.
- Caption import/export with timing validation.
- Optional transliteration and spelling suggestions as separate, reversible operations.

Acceptance requires native Bengali reviewers, representative real-world text, multiple fonts, Android screen sizes and exported-frame inspection. Do not rely only on DOM text assertions.

### 3.7 Voice and AI adapters

Each provider is an adapter behind a stable interface. Provider-specific payloads must not leak into the editor domain.

Every AI action must define:
- User intent and consent.
- Input media/text scope.
- Provider and processing region.
- Cost estimate or quota impact where relevant.
- Retention and deletion behavior.
- Cancellation and retry behavior.
- Provenance and user-visible output labeling.
- Failure and fallback behavior.

Bengali TTS acceptance includes pronunciation lists, names, regional vocabulary, code-switching, pacing, emotion control and native-speaker blind listening. No voice should be described as natural or dialect-aware without measured evidence.

### 3.8 SaaS platform

Production services are separate from the local editor:
- Authentication and session lifecycle.
- Workspace and tenant authorization.
- Project metadata database.
- Object storage with private-by-default access.
- Render job queue and isolated workers.
- Usage metering and billing.
- Notifications and support.
- Audit events and operational dashboards.

Do not store secrets in source code or client bundles. Use least-privilege service identities, secret rotation, dependency scanning, rate limits, abuse controls and tenant-isolation tests.

## 4. Data flow and failure behavior

### 4.1 Local project flow

**Import → Inspect → Add to project → Edit decisions → Preview → Validate → Render → Inspect output → Download**

At each stage:
- Show actionable errors.
- Preserve the last valid project state.
- Keep source media local.
- Allow cancellation without corrupting the project.
- Release temporary resources after completion or failure.

### 4.2 Cloud render flow

**Consent → Upload authorization → Upload → Create idempotent job → Queue → Isolated render → Validate artifact → Notify → Download → Retention expiry/deletion**

Required safeguards:
- Upload authorization is scoped to one object and expires.
- Job requests are idempotent.
- Workers have CPU, memory, disk, duration and network limits.
- User input is treated as untrusted.
- Render artifacts are private and short-lived unless the user chooses to save them.
- Cancellation stops queued work and terminates active work safely.
- Failed jobs do not expose partial artifacts as completed exports.
- Deletion covers derived media, temporary files, caches and backups according to the published retention policy.

## 5. Security, privacy and reliability requirements

### Security
- Validate file signatures and decode in constrained processes where feasible.
- Enforce upload size, duration, resolution, frame-rate and track-count limits.
- Protect against malformed project files, decompression bombs, path traversal, script injection and unsafe metadata.
- Use CSP and avoid unpinned third-party runtime dependencies in production.
- Scan and pin dependencies; review licenses and transitive packages.
- Apply CSRF protection, secure cookies, rate limiting and server-side authorization.
- Never log tokens, private media URLs, raw sensitive captions or credentials.

### Privacy
- Local-first is the default.
- Explicit consent is required before cloud media processing.
- Disclose providers, region, purpose, retention and deletion.
- Do not use user media to train models unless separately and explicitly authorized.
- Provide account export and deletion workflows before general availability.

### Reliability
- Every long-running action has progress, cancellation and timeout behavior.
- Every resource allocation has a cleanup path.
- Retries are bounded and idempotent.
- Export validation runs before a download is offered.
- Browser tab suspension, device sleep, storage exhaustion and network interruption have documented outcomes.
- Preserve recovery state without silently overwriting user work.

## 6. Quality engineering and merge gates

No single test suite can prove that software is bug-free. The release process combines automated and human evidence.

### Gate A — Static and unit checks
- Syntax and type checks.
- Lint and formatting.
- Pure timeline math, schema migration and timestamp tests.
- Property-based tests for numeric boundaries and invalid project input.
- Dependency and secret scanning.

### Gate B — Integration checks
- Editor state to composition model.
- Composition model to decoder and compositor.
- Audio mixer to encoder.
- Encoder to muxer and final artifact validator.
- Save/load compatibility across supported schema versions.
- Cancellation and cleanup across every pipeline boundary.

### Gate C — Browser automation
- Supported browser matrix.
- Import, edit, save, reload, preview and export flows.
- Keyboard, touch, responsive layout and accessibility.
- Browser permission, codec-unavailable, memory-pressure and tab-suspension cases.

### Gate D — Real media fixtures

Maintain a versioned test corpus with known expected properties:
- H.264/AAC MP4.
- WebM with VP8/VP9 and Opus.
- Variable-frame-rate phone video.
- Portrait and landscape video.
- Silent video, audio-only and image-only sources.
- Bengali captions with difficult conjuncts and mixed scripts.
- Long audio, trim boundaries and multiple overlays.
- Corrupt, truncated and unsupported inputs.

For each export, inspect container and track metadata independently, decode the artifact, compare duration and frame count, listen to audio and measure synchronization.

### Gate E — Device and human QA
- Real Android devices across low, mid and high capability tiers.
- iOS/Safari where supported.
- Slow network and offline behavior.
- Heat, battery and memory pressure.
- Bengali native-speaker review for captions and voice.
- First-time creator usability testing.

### Gate F — Release control

A candidate is BLOCKED if a required check fails, is pending, is skipped unexpectedly, lacks evidence or was run on a different commit. The final review records the exact commit SHA, workflow run IDs, test totals, manual QA evidence and known limitations. The repository owner retains merge authority.

## 7. Delivery sequence and exit criteria

### Phase 0 — Stabilize the foundation
- Restore and preserve existing repository history.
- Establish clean CI coverage for all Video Studio files.
- Validate project schema and safe import.
- Replace flaky or assertion-only tests where behavioral tests are possible.
- Define browser/device test matrix.

**Exit:** deterministic CI, clean diff, no accidental unrelated deletions, valid project import contract.

### Phase 1 — Genuine media engine
- Real source decoder adapter.
- Timestamp-aware frame scheduler.
- Shared composition model.
- Offline timeline audio mixer.
- MP4 muxing with explicit capability checks.
- Independent artifact inspection.

**Exit:** real editor project exports to valid MP4 on named supported devices with measured A/V sync and repeatable fixtures.

### Phase 2 — Professional editor core
- Multi-track timeline.
- Trimming, splitting, snapping and undo/redo.
- Overlay transforms and keyframes.
- Audio editing and fades.
- Captions and project recovery.

**Exit:** stable editing workflows on touch and desktop, with persistence and regression coverage.

### Phase 3 — Bengali intelligence
- Grapheme-safe caption layout.
- Bengali font and fallback matrix.
- Subtitle templates and timing tools.
- Optional transcription adapter.

**Exit:** native-speaker-approved captions on target Android devices and exported files.

### Phase 4 — One-minute creator workflow
- Guided template selection.
- Import a small set of clips.
- Automatic ordering and caption/voice suggestions with user control.
- Preview, fix and export.
- Minimal decisions and clear recovery.

**Exit:** measured first-time creator study demonstrates the workflow is understandable and fast; the one-minute ambition is not a guaranteed result until validated.

### Phase 5 — AI creative suite
- Script, storyboard and optional generation adapters.
- Bengali TTS and pronunciation controls.
- Provenance, consent, cost and quality evaluation.

**Exit:** each AI capability independently passes privacy, safety, reliability and Bengali quality evaluation.

### Phase 6 — SaaS infrastructure
- Accounts, workspaces, cloud storage, render queue, billing, support and operations.
- Tenant isolation, retention, deletion and incident response.

**Exit:** production security review, load tests, backup/restore drills, operational runbooks and owner-approved launch.

### Phase 7 — Global product quality
- Localization, accessibility, browser/device expansion and creator workflows.
- Performance budgets and continuous media compatibility testing.

**Exit:** published support matrix, transparent limitations and ongoing quality telemetry.

## 8. Current implementation truth

At the time this blueprint was added, the repository contains:
- A browser-local prototype with multi-clip Video A and Video B tracks, captions, project JSON, keyframes, basic effects and audio track editing.
- A real-time WebM prototype renderer.
- A constrained native MediaRecorder MP4 capability path in the editor; this is not universal MP4 encoding.
- A separate Mediabunny MP4 engine spike and synthetic browser test bench.
- A source-video seek helper with unit tests.

The following remain **NOT IMPLEMENTED / NOT VERIFIED**:
- MP4 export integrated with the editor's actual project timeline.
- A complete deterministic decoder/compositor/audio-mix pipeline.
- Independent inspection and playback verification of real exported MP4 files.
- Real-browser and Android/iOS device QA for the MP4 engine.
- Production dependency packaging and licensing review.
- Bengali ASR, production Bengali TTS and AI video generation.
- Cloud storage, accounts, render workers, billing and production deployment.

This boundary must be updated only when implementation and evidence exist.

## 9. Definition of a genuinely complete SaaS

TRTT Video Studio is not complete because the prototype looks polished or because a CI badge is green. It is complete only when:
1. A user can reliably import, edit, save, reopen and export supported real media.
2. MP4 files are independently validated and play correctly on the published device matrix.
3. Audio is audible, correctly mixed and synchronized within a published tolerance.
4. Bengali captions remain readable and correctly shaped in preview and export.
5. Bengali voice quality is evaluated and accepted by native speakers.
6. The simple creator path is validated with real first-time users.
7. Privacy, security, data deletion, billing and support are operational for SaaS features.
8. Failures are recoverable and do not silently lose work or mislabel output.
9. Automated checks and human QA are tied to the exact release candidate.
10. The owner approves release after reviewing evidence and known limitations.

**Engineering rule:** Build only what the product needs, but do not ship what has not been tested. Quality, truth and user trust outrank line count, speed and marketing claims.
