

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
