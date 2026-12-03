

## Deterministic MP4 engine spike (2026-12-03)

A separate engine module now exists at `prototype/mp4-export-engine.mjs`. It uses a pinned Mediabunny 1.66.5 browser module, deterministic frame timestamps, H.264/AVC + AAC WebCodecs preflight, MP4 muxing and a 30-second in-memory prototype duration limit. The caller must supply a composed canvas frame callback and a single timeline-aligned mixed AudioBuffer. The existing editor renderer is intentionally not connected yet because its current real-time media-element playback does not provide deterministic frame seeking or a complete offline source-audio mix.

Open `prototype/mp4-engine-test-bench.html` through a local HTTP server (not file://) to generate a synthetic 3-second test video with a test audio tone and Bengali text. The bench checks the MP4 `ftyp` signature and provides an in-browser playback element and download link. **This is an isolated engine harness, not editor-project export.** Browser execution, actual MP4 playback, audible audio, codec metadata and mobile compatibility remain NOT TESTED until a human runs the bench on real devices.

The prototype currently loads Mediabunny from a pinned jsDelivr ESM URL; this is a development spike dependency, not an acceptable production supply-chain strategy. Production must bundle/vendor the dependency, review MPL-2.0 obligations and H.264 licensing, and add independent container/track inspection.


### MP4 export hardening increment

The deterministic MP4 engine now performs pure preflight validation before codec/muxer allocation: export duration and frame count bounds, 16:9-independent canvas dimension safety limits, required decoded audio metadata, and audio/video duration alignment within one audio sample. It checks cancellation before encoder work and during frame submission, and closes media sources on success or failure. Regression tests cover invalid dimensions, malformed audio, duration drift and oversized frame schedules. These are source-level checks only; browser encoding, MP4 track inspection, real-media playback and device QA remain NOT TESTED.


### Deterministic source-video seek primitive

The MP4 engine module now exports `seekVideoToTime(video, seconds, options)`. It validates the media element, timestamp and bounded timeout; waits for metadata when needed; rejects out-of-duration seeks; waits for the browser `seeked` event and drawable readiness; and supports AbortSignal cancellation. This is a reusable decoder boundary, not yet wired into the editor's clip/overlay timeline. Automated fake-media tests cover completed seeks, already-positioned frames, invalid inputs and pre-cancelled work. Actual browser decoder behavior and frame-accurate seeking remain NOT TESTED.
