

## 2026-12-03 — MP4 engine spike implementation boundary

A separate deterministic MP4 engine module and synthetic browser test bench have been added. The engine requires WebCodecs H.264/AVC and AAC support, accepts a caller-composed canvas plus a timeline-aligned mixed AudioBuffer, writes explicit frame timestamps through Mediabunny, and checks the finalized MP4 `ftyp` signature. Initial in-memory export is capped at 30 seconds.

This does **not** yet export the editor's current timeline. Editor integration is blocked on deterministic source-frame seeking and a complete offline audio mix including Video A source audio and timeline audio. Manual browser execution, independent MP4 track/codec inspection, playback, audible audio, sync and mobile QA remain **NOT TESTED**. The CDN dependency is temporary prototype wiring, not production-approved packaging.
