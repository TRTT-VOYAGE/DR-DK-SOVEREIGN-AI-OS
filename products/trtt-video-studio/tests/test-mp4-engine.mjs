import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MP4_ENGINE_VERSION, DEFAULT_MP4_CONFIG,
  buildFrameSchedule, validateMp4ExportInputs
} from '../prototype/mp4-export-engine.mjs';

const audio = (duration=3, sampleRate=48000, numberOfChannels=2) => ({
  duration, sampleRate, numberOfChannels,
  length: Math.round(duration * sampleRate)
});

test('MP4 engine pins a reviewed Mediabunny version and bounded prototype profile', () => {
  assert.equal(MP4_ENGINE_VERSION, 'mediabunny@1.66.5');
  assert.equal(DEFAULT_MP4_CONFIG.width, 1280);
  assert.equal(DEFAULT_MP4_CONFIG.height, 720);
  assert.equal(DEFAULT_MP4_CONFIG.frameRate, 30);
  assert.equal(DEFAULT_MP4_CONFIG.maxDurationSeconds, 30);
});

test('frame schedule uses deterministic integer frame indexes and timestamps', () => {
  const frames = buildFrameSchedule(1, 4);
  assert.deepEqual(frames.map(frame => frame.timestamp), [0, 0.25, 0.5, 0.75]);
  assert.deepEqual(frames.map(frame => frame.duration), [0.25, 0.25, 0.25, 0.25]);
});

test('frame schedule preserves the exact requested final duration', () => {
  const frames = buildFrameSchedule(1.1, 4);
  assert.equal(frames.length, 5);
  assert.equal(frames[4].timestamp, 1);
  assert.ok(Math.abs(frames.reduce((sum, frame) => sum + frame.duration, 0) - 1.1) < 1e-10);
  assert.ok(Math.abs(frames[4].duration - 0.1) < 1e-10);
});

test('frame schedule rejects invalid duration, unsafe frame rates and oversized schedules', () => {
  for (const duration of [0, -1, NaN, Infinity]) {
    assert.throws(() => buildFrameSchedule(duration, 30), RangeError);
  }
  for (const frameRate of [0, -1, 1.5, 61, NaN]) {
    assert.throws(() => buildFrameSchedule(1, frameRate), RangeError);
  }
  assert.throws(() => buildFrameSchedule(100_001, 1), RangeError);
});

test('export preflight accepts an aligned audio buffer and returns a bounded frame count', () => {
  const result = validateMp4ExportInputs({
    durationSeconds: 3, frameRate: 30, width: 1280, height: 720, audioBuffer: audio()
  });
  assert.equal(result.frameCount, 90);
  assert.ok(result.durationTolerance >= 1 / 48000);
});

test('export preflight rejects audio duration drift greater than one sample', () => {
  assert.throws(() => validateMp4ExportInputs({
    durationSeconds: 3, audioBuffer: audio(3.01)
  }), /audio duration must match/i);
});

test('export preflight rejects invalid dimensions, duration limits and malformed audio', () => {
  const base = { durationSeconds: 3, audioBuffer: audio() };
  assert.throws(() => validateMp4ExportInputs({ ...base, width: 4096 }), RangeError);
  assert.throws(() => validateMp4ExportInputs({ ...base, height: 0 }), RangeError);
  assert.throws(() => validateMp4ExportInputs({ ...base, durationSeconds: 31 }), RangeError);
  assert.throws(() => validateMp4ExportInputs({ ...base, audioBuffer: null }), TypeError);
  assert.throws(() => validateMp4ExportInputs({ ...base, audioBuffer: audio(3, 0) }), TypeError);
});
