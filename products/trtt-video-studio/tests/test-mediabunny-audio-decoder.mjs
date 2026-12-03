import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MEDIABUNNY_AUDIO_DECODER_VERSION,
  decodeLocalAssetAudio
} from '../prototype/mediabunny-audio-decoder.mjs';

class FakeAudioBuffer {
  constructor(channels, length, sampleRate) {
    this.numberOfChannels = channels;
    this.length = length;
    this.sampleRate = sampleRate;
    this.duration = length / sampleRate;
  }
  getChannelData() { return new Float32Array(this.length); }
}

class FakeAudioContext {
  constructor(sampleRate = 4) { this.sampleRate = sampleRate; }
  createBuffer(channels, length, rate) { return new FakeAudioBuffer(channels, length, rate); }
}

class FakeOfflineAudioContext {
  static instances = [];
  constructor(channels, length, sampleRate) {
    this.channels = channels;
    this.length = length;
    this.sampleRate = sampleRate;
    this.sources = [];
    this.destination = {};
    FakeOfflineAudioContext.instances.push(this);
  }
  createBufferSource() {
    const source = {
      connect: () => {},
      start: (...args) => { source.startArgs = args; },
      buffer: null
    };
    this.sources.push(source);
    return source;
  }
  async startRendering() { return new FakeAudioBuffer(this.channels, this.length, this.sampleRate); }
}

const file = { size: 128, slice() { return this; } };

function createLibrary({ audioTrack = true, firstTimestamp = 0.5, duration = 1.5, chunks = [{ timestamp: 0.5, buffer: new FakeAudioBuffer(1, 4, 4) }] } = {}) {
  const state = { disposed: false, inputOptions: null, requestedRange: null };
  class BlobSource { constructor(value) { this.file = value; } }
  class Input {
    constructor(options) { state.inputOptions = options; }
    async canRead() { return true; }
    async getPrimaryAudioTrack() {
      if (!audioTrack) return null;
      return {
        async computeDuration() { return duration; },
        async getFirstTimestamp() { return firstTimestamp; },
        async getCodecParameterString() { return 'mp4a.40.2'; }
      };
    }
    dispose() { state.disposed = true; }
  }
  class AudioBufferSink {
    constructor(track) { this.track = track; }
    async *buffers(start, end) {
      state.requestedRange = [start, end];
      for (const chunk of chunks) yield chunk;
    }
  }
  return { api: { Input, BlobSource, AudioBufferSink, ALL_FORMATS: ['mp4', 'webm'] }, state };
}

async function withOfflineContext(run) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'OfflineAudioContext');
  FakeOfflineAudioContext.instances = [];
  Object.defineProperty(globalThis, 'OfflineAudioContext', {
    configurable: true, writable: true, value: FakeOfflineAudioContext
  });
  try { await run(); }
  finally {
    if (previous) Object.defineProperty(globalThis, 'OfflineAudioContext', previous);
    else delete globalThis.OfflineAudioContext;
  }
}

test('decoder module is versioned and uses the pinned local-media API contract', () => {
  assert.equal(MEDIABUNNY_AUDIO_DECODER_VERSION, '1.0.0');
});

test('local audio decode reads the primary track and pads to full source duration', async () => {
  await withOfflineContext(async () => {
    const { api, state } = createLibrary();
    const result = await decodeLocalAssetAudio({
      file, mediaDurationSeconds: 2, audioContext: new FakeAudioContext(4), library: api
    });
    assert.equal(result.hasAudio, true);
    assert.equal(result.sourceDuration, 2);
    assert.equal(result.trackCodec, 'mp4a.40.2');
    assert.equal(result.decodedChunks, 1);
    assert.equal(result.audioBuffer.length, 8);
    assert.deepEqual(state.requestedRange, [0.5, 1.5]);
    assert.deepEqual(FakeOfflineAudioContext.instances[0].sources[0].startArgs, [0.5, 0, 1]);
    assert.equal(state.disposed, true);
  });
});


test('standalone audio is rebased to its first presentation timestamp', async () => {
  await withOfflineContext(async () => {
    const { api, state } = createLibrary({
      chunks: [{ timestamp: 0.5, buffer: new FakeAudioBuffer(1, 4, 4) }]
    });
    const result = await decodeLocalAssetAudio({
      file, audioContext: new FakeAudioContext(4),
      mediaStartTimestamp: null, library: api
    });
    assert.equal(result.sourceDuration, 1);
    assert.equal(result.audioBuffer.length, 4);
    assert.deepEqual(state.requestedRange, [0.5, 1.5]);
    assert.deepEqual(FakeOfflineAudioContext.instances[0].sources[0].startArgs, [0, 0, 1]);
  });
});

test('video audio is rebased to the video first presentation timestamp', async () => {
  await withOfflineContext(async () => {
    const { api, state } = createLibrary({
      chunks: [{ timestamp: 0.5, buffer: new FakeAudioBuffer(1, 4, 4) }]
    });
    const result = await decodeLocalAssetAudio({
      file, mediaDurationSeconds: 1, mediaStartTimestamp: 0.5,
      audioContext: new FakeAudioContext(4), library: api
    });
    assert.equal(result.audioBuffer.length, 4);
    assert.deepEqual(state.requestedRange, [0.5, 1.5]);
    assert.deepEqual(FakeOfflineAudioContext.instances[0].sources[0].startArgs, [0, 0, 1]);
  });
});

test('video audio beginning after the video origin preserves its initial silence', async () => {
  await withOfflineContext(async () => {
    const { api, state } = createLibrary({
      firstTimestamp: 0.75,
      duration: 1.5,
      chunks: [{ timestamp: 0.75, buffer: new FakeAudioBuffer(1, 2, 4) }]
    });
    const result = await decodeLocalAssetAudio({
      file, mediaDurationSeconds: 1, mediaStartTimestamp: 0.5,
      audioContext: new FakeAudioContext(4), library: api
    });
    assert.equal(result.audioBuffer.length, 4);
    assert.deepEqual(state.requestedRange, [0.75, 1.5]);
    assert.deepEqual(FakeOfflineAudioContext.instances[0].sources[0].startArgs, [0.25, 0, 0.5]);
  });
});

test('video audio beginning before the video origin is trimmed to the video timeline', async () => {
  await withOfflineContext(async () => {
    const { api, state } = createLibrary({
      firstTimestamp: 0.25,
      duration: 1.5,
      chunks: [{ timestamp: 0.25, buffer: new FakeAudioBuffer(1, 4, 4) }]
    });
    const result = await decodeLocalAssetAudio({
      file, mediaDurationSeconds: 1, mediaStartTimestamp: 0.5,
      audioContext: new FakeAudioContext(4), library: api
    });
    assert.equal(result.audioBuffer.length, 4);
    assert.deepEqual(state.requestedRange, [0.5, 1.5]);
    assert.deepEqual(FakeOfflineAudioContext.instances[0].sources[0].startArgs, [0, 0.25, 0.75]);
  });
});

test('video without an audio track receives an explicit silent buffer', async () => {
  const { api, state } = createLibrary({ audioTrack: false });
  const result = await decodeLocalAssetAudio({
    file, mediaDurationSeconds: 3, audioContext: new FakeAudioContext(4), library: api
  });
  assert.equal(result.hasAudio, false);
  assert.equal(result.sourceDuration, 3);
  assert.equal(result.audioBuffer.length, 12);
  assert.equal(state.disposed, true);
});

test('source without audio is rejected when duration metadata is unavailable', async () => {
  const { api } = createLibrary({ audioTrack: false });
  await assert.rejects(decodeLocalAssetAudio({
    file, audioContext: new FakeAudioContext(4), library: api
  }), /media duration is required/i);
});

test('decoder validates local file, audio context and bounded resource limits', async () => {
  const { api } = createLibrary();
  await assert.rejects(decodeLocalAssetAudio({
    file: null, audioContext: new FakeAudioContext(4), library: api
  }), TypeError);
  await assert.rejects(decodeLocalAssetAudio({
    file, audioContext: null, library: api
  }), TypeError);
  await assert.rejects(decodeLocalAssetAudio({
    file, audioContext: new FakeAudioContext(4), library: api, maxFileBytes: 32
  }), /file exceeds/i);
  await assert.rejects(decodeLocalAssetAudio({
    file, mediaDurationSeconds: 200, audioContext: new FakeAudioContext(4),
    library: api, maxDecodedBytes: 1024
  }), /memory budget/i);
});

test('decoder enforces the combined peak budget for output and decoded source buffers', async () => {
  await withOfflineContext(async () => {
    const { api } = createLibrary({
      firstTimestamp: 0.5,
      duration: 64.5,
      chunks: [{ timestamp: 0.5, buffer: new FakeAudioBuffer(1, 128, 4) }]
    });
    await assert.rejects(decodeLocalAssetAudio({
      file,
      mediaDurationSeconds: 64,
      mediaStartTimestamp: 0.5,
      audioContext: new FakeAudioContext(4),
      library: api,
      outputChannels: 1,
      maxDecodedBytes: 1024
    }), /combined decoded audio buffers exceed/i);
  });
});

test('decoder honors cancellation before allocating the input', async () => {
  const { api, state } = createLibrary();
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(decodeLocalAssetAudio({
    file, mediaDurationSeconds: 2, audioContext: new FakeAudioContext(4),
    library: api, signal: controller.signal
  }), { name: 'AbortError' });
  assert.equal(state.inputOptions, null);
});

test('decoder aborts and disposes its input while consuming chunks', async () => {
  await withOfflineContext(async () => {
    const { api, state } = createLibrary();
    const controller = new AbortController();
    await assert.rejects(decodeLocalAssetAudio({
      file, mediaDurationSeconds: 2, audioContext: new FakeAudioContext(4),
      library: api, signal: controller.signal,
      onProgress: () => controller.abort()
    }), { name: 'AbortError' });
    assert.equal(state.disposed, true);
  });
});

test('decoder rejects missing Mediabunny API components', async () => {
  await assert.rejects(decodeLocalAssetAudio({
    file, mediaDurationSeconds: 2, audioContext: new FakeAudioContext(4),
    library: { Input: class {}, ALL_FORMATS: [], BlobSource: class {} }
  }), /missing AudioBufferSink/i);
});


test('decoder rejects malformed decoded audio chunk metadata before allocating source nodes', async () => {
  await withOfflineContext(async () => {
    const malformed = [
      { length: 0 },
      { numberOfChannels: 0 },
      { numberOfChannels: 33 },
      { sampleRate: Infinity },
      { duration: NaN }
    ];
    for (const patch of malformed) {
      const buffer = new FakeAudioBuffer(1, 4, 4);
      Object.assign(buffer, patch);
      const { api, state } = createLibrary({
        chunks: [{ timestamp: 0.5, buffer }]
      });
      await assert.rejects(decodeLocalAssetAudio({
        file, mediaDurationSeconds: 2, audioContext: new FakeAudioContext(4),
        library: api
      }), /invalid decoded audio chunk/i);
      assert.equal(state.disposed, true);
    }
  });
});

test('decoder rejects unsafe decoded chunk byte arithmetic', async () => {
  await withOfflineContext(async () => {
    const buffer = new FakeAudioBuffer(32, Number.MAX_SAFE_INTEGER, 48000);
    buffer.duration = 1;
    const { api, state } = createLibrary({
      chunks: [{ timestamp: 0.5, buffer }]
    });
    await assert.rejects(decodeLocalAssetAudio({
      file, mediaDurationSeconds: 2, audioContext: new FakeAudioContext(4),
      library: api
    }), /chunk size is outside the safe memory range/i);
    assert.equal(state.disposed, true);
  });
});
