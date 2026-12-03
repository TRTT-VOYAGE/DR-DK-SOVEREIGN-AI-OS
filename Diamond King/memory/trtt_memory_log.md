

## 2026-12-03 — MP4 engine spike code increment
- Added `products/trtt-video-studio/prototype/mp4-export-engine.mjs`: deterministic frame schedule, exact WebCodecs H.264/AVC + AAC support preflight, Mediabunny 1.66.5 MP4 Output, awaited frame backpressure, audio-buffer track, finalization and MP4 ftyp signature guard.
- Initial in-memory prototype export is bounded to 30 seconds. The caller supplies composed canvas frames and one timeline-aligned mixed AudioBuffer.
- Added `mp4-engine-test-bench.html`: synthetic 3-second canvas animation, generated audio tone and Bengali text; browser playback/download after export.
- Added unit tests for deterministic timestamps, final partial-frame duration and invalid inputs; Product Factory CI now runs all Video Studio test modules. Static harness/engine assertions added to the existing test suite.
- This is an isolated engine spike, NOT integrated into the editor timeline. Current editor renderer lacks deterministic frame seeking and a complete offline mix of Video A source audio + timeline audio. No claim of actual browser encoding or valid output yet.
- Actual browser execution, independent MP4 track/codec inspection, playback, audible audio, A/V sync, Android/iOS QA and Bengali visual QA remain NOT TESTED. CDN ESM dependency is temporary prototype wiring; production bundling, MPL-2.0 and H.264 licensing review remain required.
- No merge, deployment, paid provider, secret, upload endpoint or cloud worker. PR #253 remains owner-review-only.


## 2026-12-03 — MP4 engine test assertion repair
- First Product Factory run `47111578523` failed two new assertions only: a stale expected duration value (120 vs the intentionally lowered 30-second memory cap) and a harness-copy regex that did not match the actual “H.264 video + AAC audio” wording.
- The four frame-schedule tests passed, and the existing 27 prototype assertions passed in that run. The two test expectations were corrected; no production MP4 behavior was changed by this repair.
- A fresh CI run on the corrected head is required. Actual browser encoding and media QA remain NOT TESTED.


## Follow-up — first MP4 engine CI failure and assertion correction
- Product Factory run `47111578523` failed in the first test-bench increment: one assertion still expected a 120-second limit after the engine was deliberately capped at 30 seconds; another regex expected different wording than the harness actually displayed.
- The four frame-schedule tests passed, and the 27 existing prototype assertions passed in that run. Both test expectations were corrected; the engine runtime code was not changed by this assertion repair.
- A fresh Product Factory run for the corrected test head has not yet been returned by the workflow API; CI for the final head is **NOT VERIFIED**. Do not treat the first failed run as a pass.
- Actual browser MP4 generation, container/track inspection, playback, audio and mobile QA remain **NOT TESTED**.
