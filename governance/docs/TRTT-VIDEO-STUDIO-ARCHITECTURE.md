

## 2026-12-03 — Deterministic MP4 engine spike implemented

Added `apps/workspaces/creator-media/trtt-video-studio/prototype/mp4-export-engine.mjs` as a separate, injected-boundary engine module. It creates a Mediabunny MP4 Output with an AVC CanvasSource and AAC AudioBufferSource, writes explicit frame timestamps with awaited backpressure, finalizes the output, checks the MP4 `ftyp` signature, and returns a video/mp4 Blob. Exact WebCodecs AVC/AAC configuration support is checked before work begins. Initial in-memory export duration is capped at 30 seconds to limit browser memory exposure.

Added `mp4-engine-test-bench.html`, a synthetic three-second canvas + generated audio + Bengali text test bench. It supports browser playback and download after a generated MP4 is produced. CI now runs the MP4 frame-schedule tests and static harness/engine assertions.

**Scope boundary:** this engine spike is not yet connected to the editor project renderer. The current editor renderer depends on real-time media-element playback and WebAudio MediaRecorder capture; it does not yet provide deterministic source seeking or a complete offline mix of Video A source audio plus timeline audio. The harness therefore validates the isolated encoder/muxer path only when manually run in a capable browser. Actual browser encoding, valid track metadata, playback, audible audio, A/V sync and Android/iOS QA remain **NOT TESTED**. The CDN ESM import is temporary development wiring; production must bundle the dependency and review MPL-2.0/H.264 licensing.


## 2026-12-03 — Deterministic source-media seek primitive

Added `seekVideoToTime(video, seconds, options)` to the MP4 engine module as the first source-decoding primitive for the editor adapter. It validates media element/timestamp/timeout inputs, waits for metadata, rejects out-of-duration timestamps, awaits `seeked` and drawable readiness, and supports cancellation. Node tests use a fake media element for deterministic contract checks. The function is not yet integrated with Video A/Video B timeline composition; actual browser seek precision, keyframe behavior and decode reliability remain NOT TESTED.
