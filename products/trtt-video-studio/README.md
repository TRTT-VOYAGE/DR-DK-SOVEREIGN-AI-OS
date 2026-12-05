

## Deterministic MP4 engine spike (2026-12-03)

A separate engine module now exists at `prototype/mp4-export-engine.mjs`. It uses a pinned Mediabunny 1.66.5 browser module, deterministic frame timestamps, H.264/AVC + AAC WebCodecs preflight, MP4 muxing and a 30-second in-memory prototype duration limit. The editor adapter now supplies composed canvas frames and a single timeline-aligned mixed AudioBuffer. It decodes local media through Mediabunny and does not use the real-time MediaRecorder path for MP4.

Open `prototype/mp4-engine-test-bench.html` through a local HTTP server (not file://) to generate a synthetic 3-second test video with a test audio tone and Bengali text. The bench remains an isolated engine harness; the editor has a separate local-media MP4 adapter. Browser execution, actual MP4 playback, audible audio, codec metadata and mobile compatibility remain NOT TESTED until exercised with real browser media.

The prototype currently loads Mediabunny from a pinned jsDelivr ESM URL; this is a development spike dependency, not an acceptable production supply-chain strategy. Production must bundle/vendor the dependency, review MPL-2.0 obligations and H.264 licensing, and add independent container/track inspection.


### MP4 export hardening increment

The deterministic MP4 engine now performs pure preflight validation before codec/muxer allocation: export duration and frame count bounds, 16:9-independent canvas dimension safety limits, required decoded audio metadata, and audio/video duration alignment within one audio sample. It checks cancellation before encoder work and during frame submission, and closes media sources on success or failure. Regression tests cover invalid dimensions, malformed audio, duration drift and oversized frame schedules. These are source-level checks only; browser encoding, MP4 track inspection, real-media playback and device QA remain NOT TESTED.


### Deterministic source-video seek primitive

The MP4 engine module now exports `seekVideoToTime(video, seconds, options)`. It validates the media element, timestamp and bounded timeout; waits for metadata when needed; rejects out-of-duration seeks; waits for the browser `seeked` event and drawable readiness; and supports AbortSignal cancellation. This is a reusable decoder boundary, not yet wired into the editor's clip/overlay timeline. Automated fake-media tests cover completed seeks, already-positioned frames, invalid inputs and pre-cancelled work. Actual browser decoder behavior and frame-accurate seeking remain NOT TESTED.


### Editor-integrated deterministic MP4 pipeline

The Editor's **Render & export MP4** action now routes to `prototype/editor-mp4-export.mjs`, rather than the old native MediaRecorder MP4 capability check. The adapter:

- Builds a validated sequential Video A timeline and independently timed Video B overlays.
- Reads local source files with Mediabunny `Input`, `BlobSource`, `VideoSampleSink` and `AudioBufferSink`; source media remains in the browser and is not uploaded.
- Requests presentation-ordered source frames at deterministic output timestamps, then composes Video A, Video B, effects, fades and captions onto the output canvas.
- Decodes Video A source audio and imported Audio Track sources into a single timeline-aligned offline mix, with a bounded peak limiter.
- Wraps long Bengali caption words at grapheme boundaries instead of splitting conjuncts.
- Sends the composed canvas frames and mixed AudioBuffer to the H.264/AAC MP4 engine.
- Fails closed when a local source cannot be decoded, an audio track is missing where required, WebCodecs lacks support, or the configured browser memory/duration limits are exceeded. MP4 does not fall back to WebM.


The MP4 engine also runs an independent bounded ISO-BMFF inspection pass after muxer finalization. It checks the `ftyp`, `moov` and non-empty `mdat` boxes; video/audio handlers; H.264/AAC sample-entry identifiers; output dimensions; track durations; and exact video sample count. This is structural validation, not a decoder-based quality or playback test.

The current browser prototype remains capped at 30 seconds and has a 256 MiB combined decoded-audio budget. Serve the editor through HTTPS or a local HTTP server; browsers block the required ES-module imports when the page is opened directly through `file://`. This is not a production cloud renderer. Mediabunny is still loaded from a pinned jsDelivr ESM URL for this development spike; production must bundle/vendor the dependency and complete supply-chain, MPL-2.0 and codec/licensing review.

### Current implementation evidence boundary

Source modules and regression tests now cover timeline planning, source trim validation, overlay keyframe interpolation, frame-to-source timestamp mapping, decoded audio mixing, audio/video decoder adapters, Unicode-aware caption wrapping and VideoSample canvas composition. These source-level tests do **not** prove that the browser can decode a user's real media, encode a playable MP4, preserve measured A/V sync, or render correctly on Android/iOS. Browser execution, independent MP4 track inspection, real-media playback, performance/memory profiling and device QA remain **NOT TESTED** until those runs are performed.


### Non-zero media presentation timestamps

The local video decoder now treats `computeDuration()` as the track end timestamp and subtracts the first presentation timestamp to obtain the playable timeline duration. Timeline source times are rebased onto the absolute presentation timestamps requested from Mediabunny. The audio decoder receives the video track's presentation origin and rebases decoded audio chunks to the same zero point, while preserving any audio-track offset relative to the video. Regression tests cover non-zero video origins and audio rebasing. These are source-level tests; real-file timestamp behavior remains NOT TESTED until verified with browser-decoded media.


## DR-DK 20-Trigger Product Build Program (2026-12-03)

**Program:** TRTT Video Studio — BORN FOR BENGALI. BUILT FOR THE WORLD.  
**Target architecture:** a complete, secure, production-grade multi-tenant SaaS.  
**Code-size note:** 400,000 lines is an aspirational scale marker only, not an acceptance criterion. No filler, generated padding, duplicate modules or line-count gaming. Each increment must justify its complexity with working product behavior, tests, security controls and operational evidence.

### Trigger registry

| ID | Trigger | Deliverable | Completion gate |
|---|---|---|---|
| T01 | Architecture & repository map | System boundaries, dependency map, ADRs, ownership and build/test contracts | Reproducible architecture checks; no duplicate foundations |
| T02 | Design system & responsive shell | Tokens, components, navigation, accessible responsive app shell | Visual regression and accessibility checks |
| T03 | Professional editor workspace | Editor layout, media bin, preview, inspector and keyboard model | Interaction tests across phone/tablet/desktop breakpoints |
| T04 | Timeline engine | Multi-track model, clip operations, trims, offsets, undo/redo | Deterministic timeline and property-based tests |
| T05 | Media ingest & decode | Validated local/cloud ingest adapters, metadata and decoder lifecycle | Real-file decode matrix and resource cleanup |
| T06 | MP4 render engine | Deterministic H.264/AAC render pipeline, cancellation, progress and inspection | Playable MP4 fixtures plus real-media browser QA |
| T07 | Audio studio | Waveforms, multitrack mixing, gain, fades, sync and voice tracks | Measured sync, clipping and device playback tests |
| T08 | Effects & transitions | Non-destructive effect graph, transitions and compositing | Render parity and performance tests |
| T09 | Motion & keyframes | Transform/keyframe curves, easing, reusable animation presets | Deterministic interpolation and editor/render parity |
| T10 | Bengali caption intelligence | Bengali shaping-safe captions, SRT/VTT, timing and typography | Human-reviewed Bengali corpus and cross-platform font QA |
| T11 | Bengali voice studio | TTS provider abstraction, voice controls and alignment | Consent, quality, latency, cost and privacy validation |
| T12 | AI creation workflows | Script-to-scenes, assistive edits and prompt-driven tools | Guardrails, provenance, reproducibility and user approval |
| T13 | Templates & creator assets | Template catalog, licensing metadata and reusable assets | Rights metadata and rendering compatibility |
| T14 | Identity & authentication | Sign-up, login, sessions, recovery and account lifecycle | Security tests and abuse/rate-limit checks |
| T15 | Database & project persistence | Tenant-scoped projects, versions, autosave and recovery | Migration, isolation and restore tests |
| T16 | Cloud storage & render jobs | Private media storage, queues, workers, retries and resumability | Load, failure-recovery and retention tests |
| T17 | Plans & billing | Entitlements, subscriptions, invoices and webhook reconciliation | Sandbox lifecycle and billing-integrity tests |
| T18 | Security & tenancy | Authorization, encryption, audit events, quotas and privacy controls | Threat-model review and tenant-isolation tests |
| T19 | Observability & reliability | Logs, metrics, traces, alerts, backups and incident runbooks | SLO dashboards, backup restore and fault drills |
| T20 | Production launch gate | Deployment automation, staged rollout, support and release evidence | Owner-approved release checklist; no automatic production deploy |

### Trigger execution contract

1. A trigger is an explicit, versioned work package—not a claim that an automated GitHub comment listener or 20 live buttons already exist.
2. Before implementation: inspect current branch state, classify scope, identify dependencies and write acceptance criteria.
3. Implement only on the authorized feature branch; never write directly to `main`.
4. Each trigger must include implementation, automated tests, security/privacy review where relevant, documentation and evidence.
5. A trigger cannot be marked PASS when required tests or real-device checks are unrun. Use PASS / FAIL / NOT TESTED / TODO / BLOCKED.
6. Trigger dependencies are sequential where required; independent work may be parallelized only when it does not create conflicting edits.
7. No automatic PR merge, production deployment, paid provider activation, secret provisioning, external media upload or destructive action. These require explicit owner approval.
8. Keep the existing Draft PR in Draft until the owner reviews it. The program does not authorize merging.
9. Do not modify paused non-Video-Studio projects or unrelated OS/GitOps workflows.
10. Every trigger closes with a report of changed files, commit, test evidence, known limitations and next dependency.

### Initial execution: T01 — Architecture & repository map

**Status: IN PROGRESS — NOT PASS.**

Existing foundation identified:
- Browser editor and local media pipeline under `products/trtt-video-studio/prototype/`.
- Focused regression tests under `products/trtt-video-studio/tests/`.
- Current MP4 pipeline includes timeline planning, video/audio decode adapters, composition, muxing and bounded ISO-BMFF inspection.
- Existing evidence boundary: source-level tests do not establish real browser export, playable real-media output, measured A/V sync or mobile compatibility.

T01 acceptance work:
- Map the current app, media, timeline, render, caption, test and documentation modules.
- Record implemented / partial / missing / unverified capability states.
- Define stable module boundaries and dependency direction before adding new frameworks or services.
- Establish a trigger-to-test evidence matrix and prevent overlapping implementations.

**Current product baseline:** PR #253 remains the owner-review Draft. Latest recorded branch head before this program entry: `21a9732ca3be77f79caf975f402368df982fff36`. The current-head Product Factory CI and real browser/device MP4 QA are NOT VERIFIED. This entry does not change those statuses.


### T01 architecture inspection — first pass (2026-12-03)

Files read back from the active feature branch:
- `prototype/index.html` — 429 lines; currently combines page structure, design tokens/styles, editor state, DOM rendering, event handlers, preview playback, WebM recording, project JSON import/export and MP4 export orchestration in one inline-script page.
- `prototype/editor-mp4-export.mjs` — browser adapter that converts editor state to the deterministic export plan and coordinates local video/audio decoding and MP4 rendering.
- `prototype/timeline-export-core.mjs` — DOM-independent timeline plan, frame resolution, audio mixing, compositing and caption wrapping primitives.
- `tests/test-editor-mp4-export.mjs` — focused adapter regression tests with fake media/audio/canvas dependencies.
- Earlier inspected modules include `prototype/mp4-export-engine.mjs`, `prototype/mp4-inspector.mjs`, `prototype/mediabunny-video-decoder.mjs` and `prototype/mediabunny-audio-decoder.mjs`, with corresponding test files.

Confirmed structural findings:
1. The current editor is a browser-local prototype, not yet a multi-tenant web application.
2. The UI shell and most editor interaction logic are coupled in one large `index.html`; media/export logic is beginning to move into ES modules.
3. MP4 export has a separate adapter/core/decoder/engine boundary, while WebM still uses the inline editor's MediaRecorder flow.
4. The prototype imports local media through browser File objects and object URLs; project save/load currently uses downloadable/uploaded JSON rather than server persistence.
5. A product-local `products/trtt-video-studio/package.json` was not found at the inspected path. This is not proof that no repository-level package manifest or CI setup exists; repository-wide build configuration still needs inventory.
6. No evidence from this inspection establishes authentication, tenant isolation, cloud media storage, distributed render workers, billing or production deployment.

T01 architecture decision candidates (not yet implemented):
- Preserve the existing tested MP4 core as a stable, framework-independent package boundary.
- Extract the inline editor into separately testable modules in controlled increments: domain/project model, timeline state/commands, media asset registry, UI components and export orchestration.
- Keep browser-local processing as the default until explicit storage/provider policy and consent exist.
- Introduce backend/SaaS services only after domain contracts and threat model are reviewed; do not add a framework or cloud provider just to inflate code size.

**T01 remains IN PROGRESS — NOT PASS.** This is a first-pass inspection of selected files, not a complete repository-wide dependency, security, accessibility, build and deployment audit. No application behavior was changed by this inspection.

## T03 — Professional editor workspace increment

The local editor workspace now separates media-bin rendering from selected-clip inspection. Timeline clips can be selected into a dedicated Clip Inspector; Video A exposes visual effect and fade controls, while Video B exposes independent transform/timing fields and motion keyframes. New clips are selected automatically. Removing a selected clip clears the inspector selection.

The editor also exposes keyboard shortcuts: Space toggles preview playback, Delete/Backspace removes the selected timeline clip, and Escape stops preview or requests MP4 cancellation. Shortcuts are suppressed while typing in editable controls or while modifier keys are held.

**Regression fixed:** the prior media-bin renderer contained clip-inspector code that referenced timeline-only variables (trackName and clip) outside their scope. Importing media could therefore throw a ReferenceError. The clip-specific controls have been moved into the dedicated inspector, and regression tests now assert that media-bin rendering has no dependency on timeline clip variables.

**Evidence boundary:** the inline editor script passed a V8 syntax parse after the change. Three focused T03 static regression tests were added. Product Factory CI has not yet been observed for this revision, and browser interaction, keyboard accessibility, touch behavior and phone/tablet/desktop visual QA remain NOT TESTED. The workspace still uses the existing prototype shell; this does not complete T02's full design-system and responsive-shell deliverable.

## T04 — Transactional timeline engine increment (2026-12-03)

Added `prototype/timeline-state.mjs`, a UI-independent timeline state layer with stable IDs, validated Video A/Video B and audio clip records, trim and timeline-offset validation, caption records, atomic command application, and bounded undo/redo history. Commands cover video clip add/update/remove/reorder, audio add/update/remove, caption add/update/remove, clear, and whole-document replacement. Failed commands leave the prior document and history unchanged; snapshots are isolated copies and asynchronous transactions are rejected.

The browser editor now routes clip creation, removal, reorder, source trim edits, overlay offsets/transforms, audio trim/offset/gain edits, caption edits, clear, project import, and keyboard deletion through the timeline command/history layer. Undo and redo controls are available, with Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z shortcuts when focus is outside editable controls. Project JSON keeps backward compatibility by assigning stable IDs when older projects do not contain them.

**T04 hardening increment:** the timeline domain now enforces explicit document-size ceilings (500 video clips, 500 audio clips, 5,000 captions and 10,000 characters per caption) at the same validation boundary used by both initial document creation and every committed command. Regression coverage was extended with deterministic property-style mixed-lane reorder sequences and failed-reorder atomicity checks. This protects the local edit-state model from unbounded project payload growth; it is not a substitute for server-side quotas and request limits in the future SaaS backend.

**T04 evidence boundary:** focused Node tests cover state validation, cross-lane ID uniqueness, clip/audio/caption commands, trim/offset/gain updates, reorder, atomic failure, undo/redo, bounded history, replacement, snapshot isolation, document-size limits and mixed-lane reorder invariants. The newly updated test suite has not yet been executed or observed in a Product Factory CI run. Current branch-head Actions lookup returned no runs for either `push` or `pull_request`; separate OS Auto-Pilot / execution-worker workflows are not evidence for the Video Studio test suite and remain out of scope. Browser interaction, real media-boundary validation, responsive/touch QA and a full property-based/fuzz campaign remain NOT TESTED. The timeline export planner remains a separate rendering projection; integration of the full edit model with real-media duration metadata and a complete multi-track overlap graph is still TODO.

**Status: IN PROGRESS — NOT PASS.** This increment establishes and bounds the first transactional edit-state foundation; it does not complete the entire professional timeline, cloud persistence, collaboration, or production SaaS architecture.


### Owner target clarification — production-grade SaaS by T19

The acceptance target is **a complete production-grade SaaS by the end of T19**, not merely a local editor prototype. T14–T18 build the identity, tenant-scoped persistence, private storage/render-job infrastructure, billing, and security/tenancy foundations. **T19 (Observability & Reliability) is the integrated SaaS readiness gate**: structured logs, metrics, traces, actionable alerts, SLO/error-budget definitions, operational dashboards, backup/restore evidence, recovery and fault drills, capacity/performance evidence, and incident runbooks must work with the real application. T20 remains the final owner-approved production launch/release gate; it must not be used to defer missing core SaaS capabilities from T19.


## T05 — Media ingest & decode hardening increment (2026-12-03)

Local browser media ingestion now rejects empty or malformed file metadata, files larger than 1 GiB, and files whose browser-reported MIME type is not video, audio or image. The local media bin is capped at 500 assets, and generated asset IDs use the same collision-resistant ID helper as timeline entities. Accepted files remain browser-local; this does not add a cloud upload path.

The Mediabunny audio decoder now validates decoded chunk metadata before creating Web Audio source nodes: positive safe frame length, 1–32 channels, finite positive sample rate and duration, and safe byte arithmetic. Malformed chunks fail closed, and the decoder's existing cleanup block disposes the input on these failures. Regression coverage was added for malformed chunk metadata, unsafe decoded byte arithmetic and the local ingest validation boundary.

**T05 evidence boundary:** implementation and test source have been read back from the active feature branch. The updated Node test suite has not been executed in this environment, and no Product Factory CI run has been verified for this head. Real-file codec/container compatibility, browser decode matrix, image decode validation, actual memory profiling, cancellation under real browser decoders, object-URL lifecycle cleanup, and mobile device QA remain NOT TESTED. Cloud ingest/storage adapters are intentionally NOT IMPLEMENTED; local-only processing remains the current privacy boundary. The 1 GiB file and 500-asset limits are prototype-side safeguards, not server-side SaaS quotas.

**Status: IN PROGRESS — NOT PASS.** This increment hardens local ingest and decoded-audio validation; it does not complete production media ingest, cloud storage, real-world decode certification or the full SaaS architecture.


## T06 — MP4 render cancellation hardening (2026-12-03)

The MP4 engine now observes AbortSignal while waiting for muxer operations that can otherwise remain pending: output startup, per-frame video submission, audio submission and finalization. An abort requests muxer cancellation once, rejects the active wait with an `AbortError`, and still closes the video/audio sources through the existing finalization path. Non-abort failures continue to cancel an unfinished output while preserving the original error.

A regression test aborts during a pending video-frame submission and verifies that the export rejects as cancelled, the muxer cancellation request occurs exactly once, and both media sources are closed.

**Evidence boundary:** the implementation and test source are committed to the active feature branch. This environment has not executed the Node test suite or observed a Product Factory CI run for the new head. The change improves cancellation during muxer awaits; it does not interrupt an arbitrary in-flight browser decoder/draw callback, certify real browser encoder cancellation semantics, or establish playable real-media output. Real MP4 export, independent playback, A/V sync measurement, browser/device matrix, and memory/performance profiling remain **NOT TESTED**.

**T06 status: IN PROGRESS — NOT PASS.**

## T07 — Audio Studio fade and mix-control increment (2026-12-03)

The local Audio Track now exposes per-clip fade-in and fade-out controls alongside the existing timeline offset, source trim and gain controls. Fade settings are included in version-3 project save/load; older projects without these fields default to zero fades. Timeline state rejects negative fade values and rejects fade pairs that exceed a known trimmed source duration. The MP4 export planner independently validates the decoded trim duration and carries fade envelopes into the deterministic audio plan. The sample mixer applies those envelopes per output sample before the existing bounded peak limiter. The WebM preview/export path schedules equivalent Web Audio gain ramps so the two local render paths use the same fade intent.

Regression tests cover fade validation, project/UI source contracts, exact fade envelope samples at the configured sample rate, and rejection when fade durations exceed the trimmed clip duration.

**T07 evidence boundary:** Product Factory CI is required to establish the automated source-level regression result for this increment. No waveform display, waveform cache, dedicated voice-recording/voice-track workflow, ducking/side-chain compressor, loudness normalization standard, measured latency or A/V sync certification is claimed. Browser audio-node automation, real media playback, clipping behavior on physical devices, Bluetooth/device route changes, sample-accurate sync and long-session memory behavior remain **NOT TESTED**. The current peak limiter is a bounded offline peak-scaling pass, not a look-ahead mastering limiter or loudness processor.

**T07 status: IN PROGRESS — NOT PASS.** This increment adds editable fades and consistent local mix envelopes; it does not complete the entire Audio Studio deliverable or production audio subsystem.

## T08 — Effects & transitions: non-destructive effect-stack increment (2026-12-03)

Video Track A now supports an ordered, non-destructive stack of up to eight visual effects per clip. Supported effects are monochrome, warm, cool, vivid and soft contrast. The editor lets a creator add and remove effects without changing the source asset; the ordered stack is stored in project JSON and remains compatible with older projects that contain the former single `effect` preset. The timeline state rejects non-array stacks, unsupported effects, duplicates and stacks above the limit.

The deterministic export planner carries the validated stack into each Video A segment. A shared effect-normalization/filter helper defines the supported order and CSS filter composition. The MP4 canvas compositor and local WebM renderer both consume the same helper, avoiding separate hand-maintained effect mappings. Regression tests cover legacy normalization, stable filter composition, stack limits, invalid values, export-plan propagation and editor/project integration.

**T08 scope boundary:** this is a first effects-stack increment, not a complete effect graph. Per-effect keyframed parameters, adjustment layers, LUT/color-management workflows, overlay-track effect controls, GPU acceleration and render-parity/performance profiling remain TODO or NOT TESTED. A true transition graph with cross-dissolve, wipe and multi-source overlap rendering is NOT IMPLEMENTED; the existing per-clip fade-to-background controls remain the only transition-like behavior. No claim of visual parity is made until real browser renders are compared.

**Evidence:** source and regression tests were added on the existing Video Studio feature branch. Product Factory CI for this exact revision is pending verification. Browser preview, actual MP4/WebM output comparison, frame-level effect parity, performance on lower-spec Android devices and touch usability remain NOT TESTED.

**T08 status: IN PROGRESS — NOT PASS.** This increment establishes ordered, persisted, shared-renderer visual effect stacks. The full effects-and-transitions acceptance gate remains open.


## T09 — Motion & keyframes: shared interpolation and transactional validation (2026-12-03)

This increment hardens the existing Video B motion-keyframe system rather than rebuilding it. The DOM-independent timeline export core now exposes the canonical `normalizeOverlayKeyframes` helper. Both the MP4 export planner and the editor's live preview use the same normalized keyframe data and `interpolateOverlayTransform` implementation, removing a second hand-maintained easing/interpolation implementation from the editor.

Timeline state now validates overlay keyframe curves transactionally: keyframes are restricted to Video B overlays; supplied curves contain 2–100 points; positions are finite, ordered and unique within [0, 1]; transform values stay within supported X/Y/width/opacity bounds; and easing is limited to linear, ease-in, ease-out and ease-in-out. The editor prevents duplicate-position edits and disables adding points at the 100-keyframe limit. Project import passes keyframes through the canonical normalizer, which sorts valid imported points and rejects malformed or duplicate positions instead of silently turning invalid numeric data into misleading motion.

Regression tests cover legacy start/end fallback, canonical normalization, sorting, invalid/duplicate/non-finite positions, the 100-point limit, transform bounds, supported easing, transactional rollback on invalid edits and editor use of the shared interpolation function.

**T09 scope boundary:** this is a motion-foundation hardening increment, not a complete animation system. Bezier/custom curve editor, per-property curve controls, motion paths, reusable animation presets, keyframe clipboard/copy-paste, graph editor, audio-reactive motion and frame-by-frame preview scrubbing remain TODO. Only the existing four easing modes are supported. Motion rendering on real footage and preview/export parity still require browser evidence.

**Evidence:** implementation and regression-test changes are on the existing Video Studio feature branch. Product Factory CI for this exact revision is pending verification. Real browser preview, MP4/WebM output comparison, frame-accurate motion measurements, long-clip performance, mobile touch QA and undo/redo interaction testing remain NOT TESTED.

**T09 status: IN PROGRESS — NOT PASS.** Shared deterministic interpolation and bounded transactional keyframe validation are implemented; the complete motion-and-keyframes acceptance gate remains open.


## T10 — Bengali caption intelligence foundation (2026-12-03)

This increment strengthens the existing Bengali caption pipeline without claiming automatic speech recognition or AI translation. The export core now provides strict shared caption timestamp parsing for `HH:MM:SS` with optional one-to-three digit fractional seconds (dot or comma), safe-integer overflow rejection, canonical SRT timestamp formatting, and validated SubRip serialization. SRT output preserves Bengali Unicode and multiline cue text, validates every cue before creating a download, and defers object-URL revocation so the browser has time to consume the download.

The no-`Intl.Segmenter` fallback now keeps both ZWJ and ZWNJ sequences attached across Bengali grapheme clusters, including virama conjunct cases. Existing browser `Intl.Segmenter` shaping-aware grapheme segmentation remains preferred where available.

Regression tests cover strict timestamp parsing, fractional precision, invalid minute/second fields, malformed fractional fields, overflow, SRT round-trip formatting, Bengali/multiline text preservation, invalid cue rejection, fallback ZWNJ handling and deferred SRT download URL cleanup.

**T10 scope boundary:** this is caption text/timing/export hardening, not a complete Bengali intelligence system. Automatic speech recognition, word-level alignment, punctuation restoration, dialect-aware transcription, translation, karaoke highlighting, WebVTT export, embedded font packaging, human-reviewed Bengali corpus evaluation and cross-platform glyph/line-break visual QA remain TODO or NOT TESTED. Canvas text shaping depends on the active browser and installed font; selecting Noto Sans Bengali does not bundle or guarantee that font exists on the device.

**Evidence:** implementation and regression tests are committed to the Video Studio feature branch. Product Factory CI for the exact final revision is pending verification. Real Bengali video rendering, SRT import in external players, Android/iOS font fallback, screen-reader caption editing and human Bengali linguistic review remain NOT TESTED.

**T10 status: IN PROGRESS — NOT PASS.** Strict caption timing/SRT helpers and an additional Bengali grapheme fallback case are implemented; end-to-end Bengali caption intelligence acceptance remains open.


## T11 — Bengali Voice Studio: local voice-recording foundation (2026-12-03)

Added a Bengali-first local voice-recording panel to the Audio Track. Recording starts only after the creator presses the explicit Record voice control and grants the browser microphone permission. The browser requests echo cancellation, noise suppression and automatic gain control where supported. The creator can stop and keep the recording or cancel and discard it. A completed recording becomes a local audio asset and is added directly to the existing transactional Audio Track, where timeline offset, source trim, gain and fade controls already apply.

The recorder selects a browser-supported Opus/WebM, Opus/Ogg or MP4 audio container when available, otherwise it lets MediaRecorder choose its default. It requires a secure context (HTTPS or localhost), checks MediaRecorder support, stops microphone tracks after completion/failure, and enforces a 10-minute / 120 MB recording ceiling. The recording remains in browser memory as a Blob/object URL; it is not uploaded or sent to a voice provider.

Regression source-contract coverage checks the explicit recording controls, microphone permission boundary, local recording, size/time caps, object URL asset creation, audio-track insertion and microphone-track cleanup.

**T11 scope boundary:** this is local microphone recording, not Bengali text-to-speech or voice cloning. No AI/TTS provider, external API, paid service, secret, server upload, speech recognition, transcript alignment, speaker diarization, noise-removal model, waveform visualization or cloud voice storage is integrated. Codec availability, microphone permission UX, recording recovery after tab suspension, actual recorded-file playback, Android/iOS device behavior, long-session memory and human Bengali voice-quality review remain NOT TESTED. Browser MediaRecorder output format varies by device; the selected extension follows the recorder-reported MIME type but is not a universal compatibility guarantee.

**T11 status: IN PROGRESS — NOT PASS.** The local recording-to-Audio-Track foundation is implemented; Bengali voice generation and full cross-device audio acceptance remain open.


## T12 — AI Creation Workflows: local starter-plan foundation (2026-12-03)

Added a local creation-planning panel. A creator enters a brief, chooses Bengali/English/mixed caption language, duration (15/30/45/60 seconds) and output layout (9:16, 16:9 or 1:1), then previews a deterministic scene outline and starter captions. The creator must explicitly apply the reviewed captions; applying adds normal editable caption cues to the transactional timeline and respects the 5,000-caption limit and undo history.

The new DOM-independent `ai-creation-workflow.mjs` module validates brief length (2,000 characters), language, duration and layout; classifies a small set of common brief categories; creates bounded scene timing and safe generic starter captions; and formats timestamps. Prompt and preview content are inserted as text, not HTML. No model call, network access, media upload, provider credential or external AI service is used.

**Important honesty boundary:** this is a deterministic offline template planner and workflow scaffold, not generative AI. It does not understand arbitrary creative intent, generate scripts from facts, inspect media, create images/video, synthesize voice, or guarantee that suggested captions fit the actual footage. Every suggestion requires human review. A future model/provider adapter, consent and data-retention policy, cost controls, prompt-injection defenses, structured output validation and provider-specific evaluation are NOT IMPLEMENTED.

**T12 status: IN PROGRESS — NOT PASS.** Unit and integration tests plus Product Factory CI are the next evidence gate; model-backed generation and end-to-end creator QA remain TODO.


## T13 — Templates & creator assets: rights-aware catalog foundation (2026-12-03)

Added `prototype/creator-template-catalog.mjs`, a versioned catalog with three original scene-structure blueprints: Bengali vertical cooking, Bengali vertical travel, and mixed-language landscape product story. The catalog defines aspect ratio, duration, ordered non-overlapping scene timing, role and caption prompts. It contains no stock imagery, music, fonts, footage, external URLs or embedded media bytes.

Every template carries explicit provenance and rights-review metadata. Built-in templates remain `review-required`; instantiation for publication is deliberately blocked until rights status is explicitly approved. Creator asset records require source, creator/rights holder and license identifier; publication is denied unless status is approved. The catalog supports deterministic filtering and validation. Instantiated scenes remain review-required and contain no media asset references.

Regression tests cover catalog uniqueness, metadata, aspect/language filtering, invalid ratios, overlapping scenes, embedded media rejection, publication blocking and asset-rights decisions.

**Product boundary:** this is a reusable catalog/domain foundation, not a finished template marketplace or asset delivery service. No template preview renderer, asset upload/storage, thumbnail pipeline, search index, licensing contract, commercial redistribution grant, marketplace checkout, creator payouts or real-user catalog UI is implemented. No third-party assets are bundled. Owner/legal review is required before approving commercial publication terms.

**T13 status: IN PROGRESS — NOT PASS.** Source and test files are committed to the active feature branch; CI and runtime integration must be verified before any PASS claim.


## T15 — Database & project persistence foundation (2026-12-03)

Added a versioned project envelope and repository boundary in `prototype/project-persistence.mjs`. Records include stable id, name, schema version, revision, timestamps and a JSON document. The repository provides save/load/list/delete, optimistic revision checks, defensive copies, legacy-envelope migration and a 25 MiB serialized-record ceiling. A browser IndexedDB adapter creates a dedicated object store and updatedAt index; mutations compare the stored revision inside a read/write transaction.

Tests use an in-memory storage driver for schema bounds, cloning, migration, repository lifecycle, stale revisions and compare-and-swap conflict behavior. The IndexedDB adapter has a missing-dependency boundary test only; real browser IndexedDB integration and tab contention are NOT TESTED.

**SaaS boundary:** IndexedDB is local browser persistence, not a server database or multi-tenant SaaS persistence. The editor's existing JSON import/export flow is not yet wired to this repository. No server API, PostgreSQL, authentication, tenant isolation, cloud sync, backups, collaborative editing or production database connection is implemented.

**T15 status: IN PROGRESS — NOT PASS.** Repository contract and IndexedDB adapter are implemented; editor integration and real-browser recovery remain TODO/NOT TESTED.


## T16 — Cloud storage and render-job orchestration contracts (2026-12-03)

Added a provider-neutral object-storage boundary with normalized relative object keys, MIME/size/SHA-256 validation, upload byte-length checks, adapter checksum confirmation, stored-byte size verification and short-lived HTTPS download URL enforcement. No cloud provider, credentials, network request or media upload is enabled.

Added a render-job repository contract and in-memory reference adapter. The queue supports idempotency keys, optimistic version writes, worker leases, monotonic progress, completion, cancellation, bounded error text, exponential retry with a five-attempt ceiling and expired-lease recovery. Seven Node tests cover storage validation/integrity and the job lifecycle.

**Production boundary:** the in-memory repository is a test/reference adapter, not durable distributed queue infrastructure. Production storage must enforce authenticated tenant/project authorization server-side; a production database must enforce unique idempotency keys and atomic claim/compare-and-swap semantics. No S3/R2/GCS provider, multipart transfer, malware scanning, encryption/key management, retention/deletion policy, distributed worker, real MP4 render worker, queue broker, webhook, observability or cloud integration is connected.

**T16 foundation status: PASS — CI VERIFIED.** The committed Product Factory workflow ran the complete Video Studio suite successfully: 155 tests passed, 0 failed, 0 skipped; the seven T16 storage/queue tests are included. This PASS applies to the provider-neutral contracts and reference queue behavior only. **Production SaaS storage/render status: NOT READY.** Durable cloud provider integration, authenticated tenant enforcement, database-backed atomic claims/idempotency, distributed workers and real MP4 job execution are not implemented and cannot be called production-ready.


## T17 — Plans & billing foundation (2026-12-03)

Added a provider-neutral billing domain in `prototype/billing-domain.mjs` with focused regression coverage in `tests/test-billing-domain.mjs`.

Implemented in this increment:
- Validated plan catalog with unique plan IDs, a required free fallback plan, and typed boolean / non-negative integer entitlements. No commercial prices or payment-provider assumptions are hard-coded.
- Server-domain entitlement resolution: only `active` and `trialing` subscriptions receive their mapped paid-plan entitlements; past-due, paused, canceled and incomplete states fall back to the configured free plan.
- Safe-integer usage-limit checks and tenant / metric / period scoped usage recording with idempotency keys.
- Webhook boundary that verifies the raw request body through an injected provider-specific signature verifier before parsing or mutation.
- Trusted identity mapping: provider customer and price IDs are resolved by an injected server-side mapper into internal tenant and plan IDs. Tenant/plan values supplied in the webhook payload are not trusted.
- Subscription event idempotency and stale-event protection through an atomic repository contract; deletion events normalize to canceled.

**Evidence boundary:** the included in-memory repositories are reference/test adapters only. They are not durable, distributed or safe for multiple application instances. Production must implement transactional uniqueness and event application in a persistent database, authenticated tenant mapping, provider-specific signature verification, subscription lifecycle reconciliation, invoice records, refunds/tax handling where required, customer portal flows, payment retries, billing emails, pricing/legal review, and sandbox-to-live certification. No payment provider, invoice processor, paid service, secret, charge, or external customer data is connected.

**T17 status: IN PROGRESS — NOT PASS.** Ten focused regression tests are authored. Product Factory CI execution for the final T17 revision is not yet verified. No sandbox lifecycle, real provider webhook, invoice reconciliation, or production billing integration has been tested.


## T18 — Security & tenant-authorization foundation (2026-12-03)

Added `prototype/tenant-security.mjs` with focused regression coverage in `tests/test-tenant-security.mjs`.

Implemented in this increment:
- A fail-closed principal resolver that accepts only an identity marked verified by the configured authentication adapter, validates an HTTPS issuer and opaque subject, then loads the tenant role from a trusted membership repository.
- Active tenant membership is required. Suspended, missing, mismatched or invalid-role memberships are denied.
- Explicit owner/admin/editor/viewer permission matrix for project, media, render, billing, membership and tenant-settings actions.
- Cross-tenant resource access is denied before role checks; missing resource context and unknown actions are denied by default.
- Tenant-scoped object-key construction rejects path traversal, separators and malformed identifiers.
- Safe-integer tenant quota checks with explicit limit-exceeded errors.

**Security boundary:** this module is an authorization policy layer, not a complete authentication system. It does not verify JWT signatures, issue/revoke sessions, implement MFA/passkeys, CSRF protections, rate limiting, API transport middleware, database row-level security, encryption/key management, audit retention or incident response. The application server must call the principal resolver only after cryptographic token/session verification, obtain membership and resource ownership from trusted server-side storage, enforce authorization on every read/write/download/render operation, and use transactional database constraints/RLS to prevent cross-tenant races. Client-supplied tenant IDs, roles, project ownership and storage paths must never be treated as authoritative. The included functions do not retrofit security onto the existing browser-local editor, IndexedDB, in-memory billing repository or render-job reference adapter.

**Evidence boundary:** eleven focused regression tests are authored. CI for this exact revision, authenticated API integration, database/RLS isolation tests, penetration testing, browser/session security and real multi-tenant concurrency tests are NOT VERIFIED / NOT TESTED.

**T18 status: IN PROGRESS — NOT PASS.** This is a security-policy foundation only; production SaaS tenant isolation and end-to-end security remain NOT READY.

T18 follow-up verification: issuer-validation syntax corrected; local Node.js syntax check and 11/11 focused tests PASS. Product Factory CI and authenticated API/RLS integration remain NOT VERIFIED / NOT TESTED.


## T19 — Observability & reliability foundation (2026-12-03)

Added `prototype/observability.mjs` with focused coverage in `tests/test-observability.mjs`.

Implemented in this increment:
- Validated request/trace correlation context with normalized timestamps and service identity.
- Structured logging with bounded payloads, recursive sensitive-key redaction, email/Bearer-token masking, and sink-failure isolation so telemetry outages do not break product requests.
- In-memory counters, gauges and histogram aggregates with strict metric naming, allowlisted low-cardinality labels, cardinality ceilings, stable histogram buckets and overflow checks.
- Sanitized liveness/readiness check aggregation that reports status without leaking thrown dependency errors; required and optional checks are distinguished.

**T18 corrective follow-up:** read-back exposed literal escaped newline text in the tenant-security issuer-validation block. The source was repaired on the feature branch. Its syntax check and all eleven focused tenant-security tests passed in a local Node.js run. GitHub Product Factory CI for that exact revision remains NOT VERIFIED.

**T19 evidence boundary:** the observability module is a provider-neutral library foundation, not a deployed telemetry system. It is not yet wired to a running API/server because the product still has no production server. No log/metric/trace exporter, dashboards, alert rules, SLO/SLI service, on-call routing, durable audit store, backup/restore automation, disaster-recovery drill, incident-response exercise or production fault-injection test is implemented. The new eight-test suite passed locally under Node.js; Product Factory CI for the exact revision is NOT VERIFIED.

**Production SaaS readiness remains NOT READY.** The current product still lacks a verified production authentication/session service, transactional multi-tenant database and RLS enforcement, durable cloud object storage, distributed render workers/queue, provider-backed billing and webhook deployment, production telemetry exporters/alerts, tested backups and restore, operational runbooks, supply-chain/licensing sign-off, real MP4 browser/device acceptance and a production deployment pipeline. No provider, infrastructure, secret, paid service or external media upload was enabled.

**T19 status: IN PROGRESS — NOT PASS.** These are testable foundations only. Do not mark the product production-ready from local unit tests or a documentation checklist.


## SaaS HTTP API foundation (2026-12-03)

Added \`prototype/http-api-server.mjs\` as a Node.js HTTP transport boundary for a future hosted Video Studio service, with \`tests/test-http-api-server.mjs\` covering the public contract.

Implemented in this increment:
- Bearer-token-only transport contract; the injected authentication adapter must cryptographically verify tokens and return a verified identity. This module does not issue tokens or implement an identity provider.
- Tenant membership resolution through the existing fail-closed authorization policy.
- Tenant-scoped project collection and item routes for list, create, read, revision-aware update and delete.
- Explicit role authorization for every project operation; project service adapters must enforce tenant predicates transactionally in persistent storage.
- JSON content-type enforcement, bounded request bodies, identifier validation, exact-origin CORS allowlists, request correlation IDs and security response headers.
- Liveness/readiness endpoints and sanitized structured request logs; internal exception details and credentials are not returned to clients.

**Evidence boundary:** the server is an injectable Node.js transport foundation. No production identity provider, token/session lifecycle, persistent multi-tenant database, database row-level security, durable object store, render worker, payment provider, telemetry exporter, domain, TLS termination, secrets or production deployment is connected. The test project repository is an in-memory fixture only. Do not treat this module as a deployed or production-ready SaaS.

**Verification:** Product Factory CI run #240 on commit `bfd58ee80e5f387c28cf898b7b32c7571433114c` — **PASS**; all 200 TRTT Video Studio tests passed, including the new HTTP API integration tests. This is automated contract coverage, not production identity/database/cloud integration or live deployment. Browser/mobile MP4 export, cloud rendering, data durability, tenant isolation under database concurrency, backups/restore, billing and operational readiness remain NOT TESTED.

## Scale target clarification

The Owner's current long-term scale target is **500,000 lines of valid, purposeful code**. This is not a quality gate and must never be reached through padding, duplicated modules, generated filler or unnecessary complexity. Count only tracked, non-blank source lines in an explicitly defined source-code scope; report the counting method and repository commit. Product acceptance depends on working capabilities, tests, security, performance and operational evidence—not line count.


## PostgreSQL tenant project persistence foundation (2026-12-03)

Added:
- \`migrations/001_video_studio_projects.sql\`: tenant-composite project primary key, bounded project metadata, JSONB document constraint, revision counter, tenant/update index, forced row-level security and a tenant-context policy.
- \`prototype/postgres-project-service.mjs\`: injected PostgreSQL-compatible pool adapter. Each operation opens a transaction, sets transaction-local \`app.tenant_id\` from the server-supplied tenant context, and also includes explicit tenant predicates in parameterized SQL. Project updates use revision compare-and-swap; uniqueness conflicts are normalized.
- \`tests/test-postgres-project-service.mjs\`: fake-pool contract tests for transaction boundaries, tenant context, parameterized queries, conflict handling and connection release.

The HTTP API now requires a positive \`expectedRevision\` on project PATCH and returns HTTP 428 when the precondition is absent.

**Critical deployment requirements:** no PostgreSQL server or driver is bundled or provisioned. The deployment must run the migration, use a dedicated non-superuser role without \`BYPASSRLS\`, keep application queries inside the adapter's transaction boundary, and never accept tenant context from a client. The transaction-local GUC policy is defense-in-depth for a trusted application server; it is not protection against arbitrary SQL execution by a compromised database role. Verify the migration and isolation behavior against a real PostgreSQL instance before production.

**Verification:** Product Factory CI run #245 on the current API + PostgreSQL adapter revision — **PASS**; 209/209 Video Studio tests and 5/5 Issue Radar tests passed. This includes the new PostgreSQL adapter fake-pool contract tests and HTTP revision-precondition test. Real PostgreSQL execution, migration rollback, concurrent tenant isolation, pool reuse, backups and restore remain NOT TESTED.

### Opaque identity-session foundation

The SaaS API now has a separate opaque-session lifecycle module. It issues 256-bit random bearer tokens, stores only SHA-256 token digests, verifies expiry/revocation, updates last-seen timestamps, and supports one-time rotation through a repository contract. The PostgreSQL adapter uses parameterized SQL and a transaction for consume-and-replace rotation; migration `002_video_studio_sessions.sql` defines the session table and indexes.

**Integration boundary:** this increment does not implement a sign-up/login UI, password handling, email verification, OAuth/OIDC provider integration, MFA, device management, CSRF/browser-cookie policy, or account recovery. The PostgreSQL adapter contract tests use a fake pool; execution against a live PostgreSQL server, migration application, concurrent rotation race testing, retention cleanup and production DB-role grants remain **NOT TESTED**. The session table must be accessible only to the trusted authentication service role. Raw tokens must be delivered over TLS and never logged.


## T16 follow-up — durable tenant-scoped PostgreSQL render queue

Added `prototype/postgres-render-job-queue.mjs` and migration `003_video_studio_render_jobs.sql`.

The PostgreSQL queue is constructed with a tenant identifier that must come from a verified server-side principal. Every operation opens a transaction, installs transaction-local `app.tenant_id`, retains explicit tenant predicates and relies on forced row-level security as defense in depth. The migration adds tenant-composite identity, project foreign-key ownership, per-tenant idempotency uniqueness, bounded JSON payloads, job-state constraints and partial indexes for queued claims and expired leases.

The queue supports:
- Idempotent enqueue scoped to tenant and project.
- Tenant-scoped get and bounded cursor-style list filtering.
- Atomic worker claims using `FOR UPDATE SKIP LOCKED`.
- Lease-bound, monotonic progress heartbeats.
- Lease-bound completion with safe relative output keys.
- Bounded exponential retry, terminal attempt limits and sanitized error text.
- Cancellation and bounded expired-lease recovery.
- Transaction rollback and connection release on failure.

The new Node contract suite checks tenant context, SQL parameterization, transaction boundaries, queue transitions, idempotency, lease ownership, retry scheduling, cancellation, recovery, bounds and failure cleanup.

**Verification boundary:** tests use a scripted fake PostgreSQL pool. They validate the adapter's query contract but do not execute SQL against a real PostgreSQL server. Migration application, RLS enforcement, concurrent multi-process claims, connection-pool reuse under load, object-store integration, durable media upload and real render execution remain NOT TESTED. A production database role must be a non-superuser without BYPASSRLS; tenant context must never be accepted from the browser.

**T16 follow-up status:** implementation and fake-pool contract coverage added; Product Factory CI and live database verification pending.


## T16 follow-up — private multipart media ingest and lifecycle recovery

The media-ingest service now defines a provider-neutral multipart upload lifecycle for private project media:

- Requires a server-resolved verified tenant principal and checks the existing media:write, media:read and media:delete role permissions against the target project or asset.
- Validates safe basenames, allowlisted media MIME types, declared size, SHA-256 digest, multipart part bounds, unique contiguous part numbers and bounded URL lifetimes.
- Reserves tenant quota before creating a provider multipart session; compensates the reservation and provider session if persistence fails.
- Keeps provider upload IDs server-side. Browser-facing upload-session snapshots contain no provider upload IDs or signed URLs.
- Signs only explicitly requested part numbers through an injected storage adapter; all returned upload and download URLs must be credential-free HTTPS URLs.
- Completes multipart uploads, independently checks stored byte size and SHA-256 metadata, and creates the asset record only after integrity checks pass.
- Uses an atomic PostgreSQL repository transaction to insert media metadata and transition the upload session to completed.
- Makes assets unavailable before provider deletion; failed deletes remain in a retryable deleting state.
- Adds a bounded maintenance reconciler for expired multipart sessions and pending object deletions. The reconciler is explicitly invoked by trusted server operations; it does not schedule itself.

New modules:
- prototype/media-ingest-service.mjs
- prototype/postgres-media-asset-repository.mjs
- prototype/media-lifecycle-reconciler.mjs
- migrations/004_video_studio_media_assets.sql

New focused tests:
- tests/test-media-ingest-service.mjs
- tests/test-postgres-media-asset-repository.mjs
- tests/test-media-lifecycle-reconciler.mjs

The verified-principal resolver now marks its trusted output with verified: true, allowing server-side media services to distinguish a resolved principal from an unverified identity payload.

**Evidence boundary:** repository tests use scripted fake PostgreSQL pools. They validate SQL shape, transaction ordering and tenant parameters but do not execute migration 004 against a live PostgreSQL server or prove real RLS behavior. The media-ingest tests use an in-memory repository and fake provider adapter. No S3/R2/GCS provider, credentials, multipart network transfer, malware scanner, encryption/key management, real quota ledger, retention policy, scheduled maintenance worker, or user media upload is connected. Production rollout remains blocked on a concrete private storage adapter, transactional quota implementation, live migration/RLS verification, provider failure drills and authenticated API route integration.


## T14 identity transport and encrypted email delivery increment

The feature branch adds two optional server-side modules:

- `prototype/identity-http-server.mjs` exposes registration, login, email verification, password-reset request/completion, authenticated password change, account deactivation and logout routes. It applies strict JSON field allowlists, bounded request bodies, exact-origin CORS, no-store/security headers, sanitized failures and verified-session subject binding. Password change and deactivation never accept a browser-supplied account ID.
- `prototype/identity-email-outbox.mjs` adapts the existing identity mailer port to an encrypted durable outbox and provides a bounded worker with lease-aware delivery, retry backoff and dead-letter handling.
- `prototype/postgres-identity-outbox-repository.mjs` implements parameterized PostgreSQL queue operations using `FOR UPDATE SKIP LOCKED` and lease-token compare-and-set transitions.
- Migration `007_video_studio_identity_email_outbox.sql` stores ciphertext envelopes, not raw verification/reset tokens.

### Integration contract and limits

The HTTP server is a separate injectable transport; it is not yet mounted into the existing project/media API server. Supply the exact configured `identityIssuer`, an opaque-session `authenticate(token)` adapter, the existing identity lifecycle service, and an exact HTTPS origin allowlist. Bearer tokens are returned only in a no-store login response. This increment does not implement browser cookies, CSRF tokens, MFA, OAuth/OIDC, password-hash cryptography, a KMS, an email provider, or deployment configuration.

The outbox requires a KMS-backed authenticated-encryption adapter with key rotation and context binding. It must not be configured with a home-grown cipher or plaintext fallback. The delivery adapter should honor the supplied idempotency key because a provider may accept a message even if the worker loses its database lease before marking delivery. The SQL migration, concurrency behavior, KMS integration, provider delivery, and end-to-end account flows have not been tested against live infrastructure.

**Verification status:** GitHub Actions run #281 on PR head `a5710101ab096a753cdd94a0865c0cdb94c9366a` completed successfully. The Video Studio local prototype suite reported **383 passed, 0 failed**. This is repository CI evidence only. Live database migration/concurrency, KMS, mail provider, browser security, abuse/load, and production deployment remain **NOT TESTED**.


## T14 — identity security hardening and atomic lifecycle increment

This increment adds a composable server-side identity security layer alongside the earlier HTTP transport and encrypted email outbox:

- `prototype/identity-rate-limit.mjs` implements multi-dimensional rate-limit policies with HMAC pseudonyms. Its action names match the current lifecycle service (`register`, `login`, `verify_email`, `password_reset_request`, `password_reset_complete`, `password_change`, `account_deactivate`). Raw email, account, IP, device and request-key values are not sent to the repository.
- `prototype/postgres-identity-rate-limit-repository.mjs` performs atomic PostgreSQL fixed-window counter updates and bounded cleanup. It relies on a dedicated HMAC key and the migration's indexed bucket table.
- `prototype/identity-audit-log.mjs` records allowlisted pseudonymous identity events. Per-account streams use a SHA-256 hash chain; metadata keys and values are allowlisted to avoid storing passwords, tokens, emails or provider response bodies.
- `prototype/postgres-identity-audit-repository.mjs` serializes per-stream appends with transaction-scoped advisory locks. Migration 008 installs a database trigger that rejects ordinary UPDATE/DELETE attempts on audit rows. This is tamper-evidence, not a digital signature or protection against a privileged database administrator.
- `prototype/identity-audit-verifier.mjs` verifies contiguous pages, previous-hash links, event hashes and export manifests. `prototype/identity-audit-integrity-monitor.mjs` scans pages read-only and emits bounded alerts without attempting to repair or rewrite the chain.
- `prototype/identity-principal.mjs` resolves a principal from a valid opaque bearer session, pins the HTTPS issuer, reloads the account's current state and requires an active, verified account by default.
- `prototype/identity-credential-policy.mjs` applies a length-first password policy and an injected local/privacy-preserving compromised-password checker. It fails closed on checker errors/timeouts when required; do not connect a checker that transmits raw passwords to an external service.
- `prototype/identity-session-manager.mjs` and `prototype/postgres-identity-session-inventory.mjs` provide owner-scoped active-session inventory and per-session, other-session or all-session revocation.
- `prototype/postgres-identity-atomic-lifecycle.mjs` performs email verification, password reset, password change and account deactivation together with relevant session revocation in one PostgreSQL transaction. Password change uses an expected-hash compare-and-swap to detect concurrent changes. The lifecycle service accepts this adapter through its optional `atomicLifecycle` dependency; without it, the older adapter-based path remains available.
- `prototype/identity-security-bundle.mjs` composes the PostgreSQL adapters, rate limiter, audit log, principal resolver, credential policy, session manager and atomic lifecycle adapter. It requires separate 256-bit rate-limit and audit pseudonymization keys.

Migration `008_video_studio_identity_security.sql` creates the rate-limit buckets and hash-chained audit event tables. Apply migrations 006–008 in order through the deployment's reviewed migration process. No migration was executed against a live database in this work.

### Verification evidence

GitHub Actions Product Factory CI run **#332** on PR #262 head `249d74a443f91fd207e84af3e59d174c36ac1214` completed **SUCCESS**. The Video Studio local prototype step reported **541 tests, 541 passed, 0 failed**. The complete workflow, governance checks, Product Factory tests and Issue Radar tests also completed successfully.

### Production boundary

The successful CI run verifies repository tests and static contracts only. It does not prove live PostgreSQL migration execution, concurrent transactions under load, advisory-lock behavior in a real deployment, secret/KMS provisioning, HMAC key rotation, Argon2id implementation review, real compromised-password corpus quality, email-provider delivery, browser cookie/CSRF behavior, MFA/OIDC, abuse/load resistance, backup restoration or production deployment. These remain **NOT TESTED**. No secrets, paid services, user data or media were provisioned or transmitted.


## T14 second 5K increment — media security and render operations

The second T14 increment expands the same review PR with media-ingest security, render admission, worker operations, provenance, webhook delivery, retention and export validation contracts.

### Media and project safety
- `prototype/media-ingest-security-pipeline.mjs` checks the stored-object size and SHA-256, inspects container signatures, requires a clean malware verdict by default, bounds media-probe metadata, filters privacy-sensitive metadata and quarantines executable, unsupported or mismatched containers.
- `prototype/media-ingest-service.mjs` can accept an injected security pipeline and refuses asset promotion unless the result is explicitly clean.
- `prototype/render-input-snapshot.mjs` creates deterministic, revisioned snapshots from JSON timeline data and server-verified source checksums. It rejects remote media URLs, credential-bearing fields, prototype-pollution keys and oversized/deep structures.
- `prototype/project-export-validator.mjs` validates portable export manifests, safe relative paths, file hashes, content types and total-size budgets.
- `prototype/render-artifact-integrity-auditor.mjs` compares tenant-scoped artifact metadata, storage bytes and provenance manifests. It is read-only and records discrepancies through an append-only finding adapter.

### Render control plane
- `prototype/render-admission-policy.mjs` evaluates trusted plan entitlements, concurrency, duration, resolution, codec, source quota, bitrate and estimated output/storage budgets before reservation.
- `prototype/render-submission-service.mjs` coordinates project authorization, admission reservation, idempotent queue insertion and compensation when enqueue fails.
- `prototype/render-worker-supervisor.mjs` manages bounded worker concurrency, polling backoff, readiness, telemetry and graceful shutdown. Worker loops yield between completed iterations to avoid event-loop starvation.
- `prototype/render-worker-capacity-governor.mjs` derives a conservative worker ceiling from injected CPU, memory and GPU telemetry and manages tenant-scoped capacity leases.
- `prototype/render-engine-capability-registry.mjs` and `prototype/render-worker-router.mjs` route jobs only to live workers that advertise the required codec, container, dimensions, frame rate, memory and pool.
- `prototype/render-queue-health-evaluator.mjs` evaluates queue depth, oldest age, failure ratio, worker health and expired leases against configured SLO thresholds.
- `prototype/render-job-transition-guard.mjs` validates legal render-state transitions, actor permissions, optimistic versions, worker leases and success/failure invariants.
- `prototype/render-cancellation-coordinator.mjs` coordinates cancellation intent, worker signaling, queue cancellation, staging cleanup and capacity release with explicit cleanup-pending results.
- `prototype/render-retry-policy.mjs` retries only known transient infrastructure faults with bounded exponential delay and jitter; deterministic media, security and entitlement failures remain terminal.

### Output integrity, webhooks and retention
- `prototype/render-provenance-manifest.mjs` creates canonical content-addressed provenance manifests and supports optional signing through an injected KMS/HSM adapter.
- `prototype/render-output-publisher.mjs` verifies staging bytes, copies to a derived immutable destination, re-verifies final bytes and commits publication with a compare-and-set repository adapter.
- `prototype/render-webhook-signature.mjs` signs exact payload bytes with timestamped HMAC-SHA256 and constant-time verification.
- `prototype/render-webhook-delivery-worker.mjs` provides bounded at-least-once delivery, an explicit HTTPS host allowlist, redirect rejection, retry/dead-letter behavior and stable event IDs.
- `prototype/postgres-render-webhook-repository.mjs` persists webhook deliveries with tenant transaction context, idempotency, SKIP LOCKED claims and bounded leases.
- Migration `009_video_studio_render_webhooks.sql` creates the tenant-isolated webhook outbox and claim/dead-letter indexes. It has not been applied to a live database.
- `prototype/render-artifact-retention.mjs` implements legal-hold-aware, tenant-scoped two-phase artifact deletion.

### Configuration and API contracts
- `prototype/video-studio-runtime-config.mjs` validates HTTPS origins, PostgreSQL URLs, key references, CORS allowlists and bounded runtime settings without reading process.env or exposing secret values.
- `docs/openapi-http-api-v1.yaml` describes the currently implemented project and media HTTP routes; the API host is a deployment placeholder.
- `docs/production-operations-runbook.md` records deployment gates, rollback, incident playbooks, SLO signals, backup/restore expectations and release evidence requirements.

### Verification boundary
The second 5K increment is measured against the PR diff, not as a claim of production readiness. GitHub Actions Product Factory CI run **#357** on source/test head `351518ba563c2066e34b7a1ee6c2c2f7e6e40b41` completed **SUCCESS**: **784 tests passed, 0 failed**. The subsequent PR head change only adds append-only memory evidence. Live PostgreSQL execution, migration application, KMS provisioning, object storage, scanner/probe deployment, webhook destinations, worker fleet, backup restoration, load testing and production rollout remain **NOT TESTED**. No secrets, paid services or customer media were provisioned or transmitted.
