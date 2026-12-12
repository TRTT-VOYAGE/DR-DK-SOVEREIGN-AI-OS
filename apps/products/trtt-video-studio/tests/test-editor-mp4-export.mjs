import test from 'node:test';
import assert from 'node:assert/strict';
import { makeMp4Fixture } from './mp4-test-fixture.mjs';
import { exportEditorTimelineToMp4 } from '../prototype/editor-mp4-export.mjs';

class FakeAudioBuffer {
  constructor(channels, length, sampleRate) {
    this.numberOfChannels = channels;
    this.length = length;
    this.sampleRate = sampleRate;
    this.duration = length / sampleRate;
    this.data = Array.from({ length: channels }, () => new Float32Array(length));
  }
  getChannelData(channel) { return this.data[channel]; }
}

class FakeAudioContext {
  constructor(sampleRate = 48000) { this.sampleRate = sampleRate; }
  createBuffer(channels, length, rate) { return new FakeAudioBuffer(channels, length, rate); }
}

class FakeCanvas {
  constructor() {
    this.width = 1280;
    this.height = 720;
    this.context = {
      save() {}, restore() {},
      fillRect() {}, drawImage() {}, fillText() {},
      measureText(text) { return { width: text.length * 12 }; }
    };
  }
  getContext() { return this.context; }
}

function createLibrary() {
  const state = {
    disposedInputs: 0,
    samplesCreated: 0,
    samplesClosed: 0,
    encodedFrames: 0,
    audioAdded: false,
    outputMime: 'video/mp4; codecs="avc1.42001f, mp4a.40.2"'
  };
  class BlobSource { constructor(file) { this.file = file; } }
  class Input {
    constructor() {}
    async canRead() { return true; }
    async getPrimaryVideoTrack() {
      return {
        async canDecode() { return true; },
        async computeDuration() { return 2; },
        async getFirstTimestamp() { return 0; },
        async getDisplayWidth() { return 640; },
        async getDisplayHeight() { return 360; }
      };
    }
    async getPrimaryAudioTrack() { return null; }
    dispose() { state.disposedInputs += 1; }
  }
  class VideoSampleSink {
    constructor() {}
    samplesAtTimestamps(timestamps) {
      let index = 0;
      return {
        async next() {
          if (index >= timestamps.length) return { done: true };
          state.samplesCreated += 1;
          const sample = {
            displayWidth: 640,
            displayHeight: 360,
            drawWithFit() {},
            close() { state.samplesClosed += 1; }
          };
          index += 1;
          return { done: false, value: sample };
        },
        async return() { return { done: true }; }
      };
    }
  }
  class AudioBufferSink {}
  class BufferTarget { constructor() { this.buffer = null; } }
  class Mp4OutputFormat {}
  class Quality { constructor(options) { this.options = options; } }
  class CanvasSource {
    constructor() { this.closed = false; }
    async add() { state.encodedFrames += 1; }
    close() { this.closed = true; }
  }
  class AudioBufferSource {
    constructor() { this.closed = false; }
    async add(buffer) { state.audioAdded = buffer.duration === 2; }
    close() { this.closed = true; }
  }
  class Output {
    constructor({ target }) { this.target = target; }
    addVideoTrack() {}
    addAudioTrack() {}
    async start() {}
    async finalize() {
      this.target.buffer = makeMp4Fixture({
        durationSeconds: 2, frameRate: 30, width: 1280, height: 720
      }).buffer;
    }
    async getMimeType() { return state.outputMime; }
    async cancel() {}
  }
  return {
    state,
    api: {
      Input, ALL_FORMATS: [], BlobSource, VideoSampleSink, AudioBufferSink,
      Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource, Quality
    }
  };
}

async function withBrowserGlobals(run) {
  const keys = ['HTMLCanvasElement', 'VideoEncoder', 'AudioEncoder'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  class Encoder {
    static async isConfigSupported(config) { return { supported: true, config }; }
  }
  Object.defineProperty(globalThis, 'HTMLCanvasElement', { configurable: true, writable: true, value: FakeCanvas });
  Object.defineProperty(globalThis, 'VideoEncoder', { configurable: true, writable: true, value: Encoder });
  Object.defineProperty(globalThis, 'AudioEncoder', { configurable: true, writable: true, value: Encoder });
  try { await run(); }
  finally {
    for (const key of keys) {
      const descriptor = previous.get(key);
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
}

test('editor MP4 adapter composes local video decoding, audio mix and MP4 encoding', async () => {
  await withBrowserGlobals(async () => {
    const { api, state: libraryState } = createLibrary();
    const localFile = { size: 1024, slice() { return this; } };
    const progress = [];
    const result = await exportEditorTimelineToMp4({
      state: {
        assets: [{ id: 'video-1', name: 'local.mp4', kind: 'video', file: localFile }],
        clips: [{ id: 'clip-1', assetId: 'video-1', track: 'A', inPoint: 0, outPoint: 2 }],
        audioClips: [],
        cues: [{ start: '00:00:00.000', end: '00:00:01.000', text: 'বাংলা পরীক্ষা' }]
      },
      canvas: new FakeCanvas(),
      audioContext: new FakeAudioContext(),
      library: api,
      onProgress: item => progress.push(item)
    });
    assert.equal(result.blob.type, libraryState.outputMime);
    assert.equal(result.plan.duration, 2);
    assert.equal(result.plan.frameCount, 60);
    assert.equal(libraryState.encodedFrames, 60);
    assert.equal(libraryState.samplesCreated, 60);
    assert.equal(libraryState.samplesClosed, 60);
    assert.equal(libraryState.audioAdded, true);
    assert.equal(libraryState.disposedInputs, 2);
    assert.ok(progress.some(item => item.stage === 'encode-mp4' && item.completed === 60));
    assert.ok(progress.some(item => item.stage === 'complete'));
  });
});

test('editor MP4 adapter rejects missing or invalid editor state before decoding', async () => {
  await assert.rejects(exportEditorTimelineToMp4({ state: null }), TypeError);
  await assert.rejects(exportEditorTimelineToMp4({
    state: { assets: [], clips: [], audioClips: [], cues: [] },
    canvas: new FakeCanvas(), audioContext: new FakeAudioContext()
  }), /at least one clip/i);
});

test('editor MP4 adapter rejects missing local media and unsupported audio-only timeline sources', async () => {
  await withBrowserGlobals(async () => {
    const { api } = createLibrary();
    await assert.rejects(exportEditorTimelineToMp4({
      state: {
        assets: [{ id: 'video-1', kind: 'video', file: null }],
        clips: [{ assetId: 'video-1', track: 'A', inPoint: 0, outPoint: 2 }],
        audioClips: [], cues: []
      },
      canvas: new FakeCanvas(), audioContext: new FakeAudioContext(), library: api
    }), /missing its original local File/i);
  });
});

test('editor MP4 adapter cancels before opening media inputs', async () => {
  const controller = new AbortController();
  controller.abort();
  const { api, state } = createLibrary();
  await assert.rejects(exportEditorTimelineToMp4({
    state: {
      assets: [{ id: 'video-1', kind: 'video', file: { size: 1, slice() { return this; } } }],
      clips: [{ assetId: 'video-1', track: 'A', inPoint: 0, outPoint: 2 }],
      audioClips: [], cues: []
    },
    canvas: new FakeCanvas(), audioContext: new FakeAudioContext(),
    library: api, signal: controller.signal
  }), { name: 'AbortError' });
  assert.equal(state.disposedInputs, 0);
});
