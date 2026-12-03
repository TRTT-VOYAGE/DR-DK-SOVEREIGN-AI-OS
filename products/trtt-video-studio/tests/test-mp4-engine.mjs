import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MP4_ENGINE_VERSION,
  DEFAULT_MP4_CONFIG,
  buildFrameSchedule
} from '../prototype/mp4-export-engine.mjs';

test('MP4 engine pins a reviewed Mediabunny version and bounded prototype profile', () => {
  assert.equal(MP4_ENGINE_VERSION, 'mediabunny@1.66.5');
  assert.equal(DEFAULT_MP4_CONFIG.width, 1280);
  assert.equal(DEFAULT_MP4_CONFIG.height, 720);
  assert.equal(DEFAULT_MP4_CONFIG.frameRate, 30);
  assert.equal(DEFAULT_MP4_CONFIG.maxDurationSeconds, 120);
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

test('frame schedule rejects invalid duration and unsafe frame rates', () => {
  for (const duration of [0, -1, NaN, Infinity]) {
    assert.throws(() => buildFrameSchedule(duration, 30), RangeError);
  }
  for (const frameRate of [0, -1, 1.5, 61, NaN]) {
    assert.throws(() => buildFrameSchedule(1, frameRate), RangeError);
  }
});
