

## Deterministic MP4 engine spike (2026-12-03)

A separate engine module now exists at `prototype/mp4-export-engine.mjs`. It uses a pinned Mediabunny 1.66.5 browser module, deterministic frame timestamps, H.264/AVC + AAC WebCodecs preflight, MP4 muxing and a 30-second in-memory prototype duration limit. The caller must supply a composed canvas frame callback and a single timeline-aligned mixed AudioBuffer. The existing editor renderer is intentionally not connected yet because its current real-time media-element playback does not provide deterministic frame seeking or a complete offline source-audio mix.

Open `prototype/mp4-engine-test-bench.html` through a local HTTP server (not file://) to generate a synthetic 3-second test video with a test audio tone and Bengali text. The bench checks the MP4 `ftyp` signature and provides an in-browser playback element and download link. **This is an isolated engine harness, not editor-project export.** Browser execution, actual MP4 playback, audible audio, codec metadata and mobile compatibility remain NOT TESTED until a human runs the bench on real devices.

The prototype currently loads Mediabunny from a pinned jsDelivr ESM URL; this is a development spike dependency, not an acceptable production supply-chain strategy. Production must bundle/vendor the dependency, review MPL-2.0 obligations and H.264 licensing, and add independent container/track inspection.
