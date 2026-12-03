import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MEDIABUNNY_VIDEO_DECODER_VERSION,
  openLocalVideoAsset,
  createVideoFrameIterator
} from '../prototype/mediabunny-video-decoder.mjs';

const file = { size: 100, slice() { return this; } };

function createLibrary({ canRead = true, hasVideo = true, decodable = true } = {}) {
  const state = { disposed: false, requestedTimestamps: null, inputCreated: false };
  class BlobSource { constructor(value) { this.file = value; } }
  class VideoSampleSink {
    constructor(track) { this.track = track; }
    samplesAtTimestamps(timestamps) {
      state.requestedTimestamps = timestamps;
      let index = 0;
      return {
        async next() {
          if (index >= timestamps.length) return { done: true };
          return { done: false, value: { timestamp: timestamps[index++] } };
        },
        async return() { return { done: true }; }
      };
    }
  }
  class Input {
    constructor() { state.inputCreated = true; }
    async canRead() { return canRead; }
    async getPrimaryVideoTrack() {
      if (!hasVideo) return null;
      return {
        async canDecode() { return decodable; },
        async computeDuration() { return 4; },
        async getFirstTimestamp() { return 0.04; },
        async getDisplayWidth() { return 640; },
        async getDisplayHeight() { return 360; }
      };
    }
    dispose() { state.disposed = true; }
  }
  return {
    api: { Input, BlobSource, VideoSampleSink, ALL_FORMATS: [] },
    state
  };
}

test('video decoder exposes a versioned frame-accurate input adapter', () => {
  assert.equal(MEDIABUNNY_VIDEO_DECODER_VERSION, '1.0.0');
});

test('video input reads local file metadata and exposes a frame sink', async () => {
  const { api, state } = createLibrary();
  const asset = await openLocalVideoAsset({ file, library: api });
  assert.equal(asset.duration, 3.96);
  assert.equal(asset.endTimestamp, 4);
  assert.equal(asset.firstTimestamp, 0.04);
  assert.equal(asset.width, 640);
  assert.equal(asset.height, 360);
  assert.ok(asset.sink);
  asset.dispose();
  assert.equal(state.disposed, true);
});

test('video frame iterator offsets timeline timestamps by the first presentation timestamp', async () => {
  const { api, state } = createLibrary();
  const asset = await openLocalVideoAsset({ file, library: api });
  const iterator = createVideoFrameIterator(asset, [0, 0.5, 1.25]);
  const first = await iterator.next();
  const second = await iterator.next();
  assert.equal(first.value.timestamp, 0.04);
  assert.equal(second.value.timestamp, 0.54);
  assert.deepEqual(state.requestedTimestamps, [0.04, 0.54, 1.29]);
  await iterator.return();
  asset.dispose();
});

test('video frame iterator rejects empty, non-finite and out-of-order timestamps', async () => {
  const { api } = createLibrary();
  const asset = await openLocalVideoAsset({ file, library: api });
  assert.throws(() => createVideoFrameIterator(asset, []), /at least one/i);
  assert.throws(() => createVideoFrameIterator(asset, [0, NaN]), /not finite/i);
  assert.throws(() => createVideoFrameIterator(asset, [1, 0.5]), /sorted/i);
  assert.throws(() => createVideoFrameIterator(asset, [3.96]), /outside the playable video duration/i);
  asset.dispose();
});

test('video decoder rejects unreadable files, missing tracks and unsupported codecs', async () => {
  await assert.rejects(openLocalVideoAsset({ file, library: createLibrary({ canRead: false }).api }), /cannot read/i);
  await assert.rejects(openLocalVideoAsset({ file, library: createLibrary({ hasVideo: false }).api }), /video track/i);
  await assert.rejects(openLocalVideoAsset({ file, library: createLibrary({ decodable: false }).api }), /cannot decode/i);
});

test('video decoder enforces local file size and cancellation before input creation', async () => {
  const { api, state } = createLibrary();
  await assert.rejects(openLocalVideoAsset({ file, library: api, maxFileBytes: 10 }), /size limit/i);
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(openLocalVideoAsset({ file, library: api, signal: controller.signal }), { name: 'AbortError' });
  assert.equal(state.inputCreated, false);
});
