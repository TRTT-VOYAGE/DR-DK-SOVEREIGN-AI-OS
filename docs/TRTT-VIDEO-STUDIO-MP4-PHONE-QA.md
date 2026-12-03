# TRTT Video Studio — Real MP4 Phone QA

**Purpose:** Record human-device verification of a real H.264/AAC MP4 file. Automated source tests are not a substitute for this check.

## Status

- App/editor-project MP4 export: **NOT IMPLEMENTED / NOT TESTED**.
- Synthetic phone-compatibility sample: generated separately for manual playback.
- Human phone playback result: **NOT TESTED — awaiting owner test**.
- Audio/video synchronization result: **NOT TESTED — awaiting owner test**.
- Bengali glyph appearance result: **NOT TESTED — awaiting owner test**.

## Synthetic phone sample specification

- Container: MP4
- Video: H.264 Constrained Baseline, 1280×720, 30 fps, yuv420p
- Audio: AAC-LC, 48 kHz, stereo
- Duration: 6 seconds
- Bengali text is shaped and rasterized into the video frames using Noto Sans Bengali with a HarfBuzz/RAQM-capable renderer.
- Three short 880 Hz audio beeps are placed at 1s, 3s and 5s, aligned to visible cyan indicator flashes.
- This is a standalone compatibility sample, **not an export from an editor project**, and it does not prove that the browser MP4 engine works.

## Owner phone test

1. Download the MP4 to the Android/iPhone device; do not judge it only inside a browser preview.
2. Open it in the device's normal video player and play from beginning to end.
3. Confirm that the Bengali text has no missing-glyph boxes, broken conjuncts, clipped marks, unexpected line breaks or unreadable scaling.
4. Confirm that each audible beep occurs at the same moment as the cyan circle flash (around 1s, 3s and 5s).
5. Confirm that playback does not freeze, go black, lose audio or stop early.
6. If possible, replay with headphones and with the device speaker.

## Acceptance record

Do not mark PASS based on CI or this document. The owner must report the tested device/model, OS/player, and observed result. Until then, all human playback checks remain **NOT TESTED**.

| Check | Result |
|---|---|
| Device opens and plays MP4 | NOT TESTED |
| Bengali glyphs and conjuncts visually correct | NOT TESTED |
| Three audio beeps audible | NOT TESTED |
| Beeps aligned with cyan flashes | NOT TESTED |
| Full six-second playback without failure | NOT TESTED |
| Editor-generated project MP4 | NOT IMPLEMENTED |

## Next engineering gate

After phone compatibility is confirmed, continue the product MP4 engine: vendor/pin the muxer dependency, execute the browser test bench on a real browser, independently inspect MP4 tracks/timestamps, then implement deterministic editor source decoding and offline audio mixing before connecting editor projects to MP4 export.
