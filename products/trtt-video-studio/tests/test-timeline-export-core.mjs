import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TIMELINE_EXPORT_CORE_VERSION,
  buildTimelineExportPlan,
  resolveTimelineFrame,
  interpolateOverlayTransform,
  normalizeOverlayKeyframes,
  mixTimelineAudio,
  wrapCaptionText,
  parseCaptionTimestamp,
  formatSrtTimestamp,
  serializeSrt,
  drawTimelineFrame,
  normalizeVideoEffects,
  getVideoEffectFilter
} from '../prototype/timeline-export-core.mjs';

const durations = { a: 4, b: 3, overlay: 2, music: 5 };
const baseVideo = [
  { id: 'a1', assetId: 'a', inPoint: 1, outPoint: 3, effect: 'warm', fadeIn: 0.25, fadeOut: 0.5 },
  { id: 'a2', assetId: 'b', inPoint: 0, outPoint: 2 }
];

test('timeline export core exposes a versioned deterministic planning module', () => {
  assert.equal(TIMELINE_EXPORT_CORE_VERSION, '1.0.0');
});

test('video effect stacks normalize legacy presets and compose in a stable order', () => {
  assert.deepEqual(normalizeVideoEffects('warm'), ['warm']);
  assert.deepEqual(normalizeVideoEffects(['mono', 'vivid']), ['mono', 'vivid']);
  assert.equal(getVideoEffectFilter(['warm', 'vivid']), 'sepia(.35) saturate(1.25) saturate(1.35) contrast(1.08)');
  assert.equal(getVideoEffectFilter([]), 'none');
  assert.throws(() => normalizeVideoEffects(['mono', 'mono']), /duplicates/i);
  assert.throws(() => normalizeVideoEffects(['mono', 'warm', 'cool', 'vivid', 'soft', 'mono', 'warm', 'cool', 'soft']), /at most 8/i);
  assert.throws(() => normalizeVideoEffects(['unknown']), /unsupported video effect/i);
});

test('export plan preserves a validated non-destructive effect stack', () => {
  const plan = buildTimelineExportPlan({
    videoClips: [{ id: 'fx', assetId: 'a', inPoint: 0, outPoint: 2, effects: ['warm', 'vivid'] }],
    assetDurations: { a: 2 }
  });
  assert.deepEqual(plan.baseSegments[0].effects, ['warm', 'vivid']);
  assert.throws(() => buildTimelineExportPlan({
    videoClips: [{ assetId: 'a', inPoint: 0, outPoint: 2, effects: ['mono', 'mono'] }],
    assetDurations: { a: 2 }
  }), /duplicates/i);
});


test('plan lays Video A clips consecutively and derives exact duration', () => {
  const plan = buildTimelineExportPlan({ videoClips: baseVideo, assetDurations: durations, frameRate: 30 });
  assert.equal(plan.duration, 4);
  assert.equal(plan.frameCount, 120);
  assert.deepEqual(plan.baseSegments.map(segment => [segment.timelineStart, segment.timelineEnd]), [[0, 2], [2, 4]]);
  assert.equal(plan.baseSegments[0].sourceIn, 1);
  assert.equal(plan.baseSegments[0].sourceOut, 3);
});

test('plan creates source-audio segments for each Video A clip', () => {
  const plan = buildTimelineExportPlan({ videoClips: baseVideo, assetDurations: durations });
  assert.equal(plan.audioSegments.length, 2);
  assert.deepEqual(plan.audioSegments.map(segment => segment.kind), ['video-source', 'video-source']);
  assert.deepEqual(plan.audioSegments.map(segment => segment.timelineStart), [0, 2]);
});

test('plan validates overlays, source trims and their timeline bounds', () => {
  const plan = buildTimelineExportPlan({
    videoClips: baseVideo,
    overlayClips: [{ id: 'ov1', assetId: 'overlay', inPoint: 0.25, outPoint: 1.75, timelineStart: 1 }],
    assetDurations: durations
  });
  assert.equal(plan.overlays[0].timelineEnd, 2.5);
  assert.throws(() => buildTimelineExportPlan({
    videoClips: baseVideo,
    overlayClips: [{ assetId: 'overlay', timelineStart: 3 }],
    assetDurations: durations
  }), /extends beyond/i);
  assert.throws(() => buildTimelineExportPlan({
    videoClips: [{ assetId: 'a', inPoint: 4, outPoint: null }],
    assetDurations: durations
  }), /invalid source trim/i);
});

test('plan rejects missing source assets, empty Video A and invalid frame rates', () => {
  assert.throws(() => buildTimelineExportPlan({ videoClips: [], assetDurations: durations }), /at least one Video A/i);
  assert.throws(() => buildTimelineExportPlan({ videoClips: [{ assetId: 'missing' }], assetDurations: durations }), /source duration/i);
  assert.throws(() => buildTimelineExportPlan({ videoClips: baseVideo, assetDurations: durations, frameRate: 30.5 }), /integer/i);
});

test('plan rejects duplicate Video A and Video B segment ids before frame iterator creation', () => {
  assert.throws(() => buildTimelineExportPlan({
    videoClips: [
      { id: 'duplicate', assetId: 'a', inPoint: 0, outPoint: 1 },
      { id: 'duplicate', assetId: 'b', inPoint: 0, outPoint: 1 }
    ],
    assetDurations: durations
  }), /segment ids must be unique/i);
  assert.throws(() => buildTimelineExportPlan({
    videoClips: [{ id: 'shared', assetId: 'a', inPoint: 0, outPoint: 1 }],
    overlayClips: [{ id: 'shared', assetId: 'overlay', inPoint: 0, outPoint: 1 }],
    assetDurations: durations
  }), /segment ids must be unique/i);
});

test('plan rejects timeline and frame-count limits before rendering', () => {
  assert.throws(() => buildTimelineExportPlan({ videoClips: baseVideo, assetDurations: durations, maxDurationSeconds: 3 }), /export limit/i);
  assert.throws(() => buildTimelineExportPlan({
    videoClips: [{ assetId: 'long', inPoint: 0, outPoint: 2000 }],
    assetDurations: { long: 2000 }, frameRate: 60, maxDurationSeconds: 4000
  }), /frame count/i);
});

test('audio clips are trimmed, positioned, gained and bounded by Video A duration', () => {
  const plan = buildTimelineExportPlan({
    videoClips: baseVideo,
    audioClips: [{ id: 'music1', assetId: 'music', inPoint: 1, outPoint: 3, timelineStart: 1, gain: 0.5 }],
    assetDurations: durations
  });
  const segment = plan.audioSegments.at(-1);
  assert.equal(segment.kind, 'audio-clip');
  assert.equal(segment.sourceIn, 1);
  assert.equal(segment.timelineStart, 1);
  assert.equal(segment.duration, 2);
  assert.equal(segment.gain, 0.5);
  assert.throws(() => buildTimelineExportPlan({
    videoClips: baseVideo,
    audioClips: [{ assetId: 'music', timelineStart: 3, inPoint: 0, outPoint: 2 }],
    assetDurations: durations
  }), /extends beyond/i);
});

test('audio clip fade envelopes shape samples without changing timeline alignment', () => {
  const plan = buildTimelineExportPlan({
    videoClips: [{ id: 'v', assetId: 'a', inPoint: 0, outPoint: 2 }],
    audioClips: [{
      id: 'music-fade', assetId: 'music', inPoint: 0, outPoint: 2,
      timelineStart: 0, gain: 1, fadeIn: 0.5, fadeOut: 0.5
    }],
    assetDurations: { a: 2, music: 2 }
  });
  const source = new FakeAudioBuffer(1, 8, 4);
  const music = new FakeAudioBuffer(1, 8, 4);
  music.data[0].fill(0.8);
  const result = mixTimelineAudio({
    plan, decodedAudio: { a: source, music },
    audioContext: new FakeAudioContext(4)
  });
  const mixed = result.audioBuffer.getChannelData(0);
  assert.equal(mixed[0], 0);
  assert.ok(Math.abs(mixed[1] - 0.4) < 1e-6);
  assert.ok(Math.abs(mixed[2] - 0.8) < 1e-6);
  assert.ok(Math.abs(mixed[6] - 0.8) < 1e-6);
  assert.ok(Math.abs(mixed[7] - 0.4) < 1e-6);
  assert.throws(() => buildTimelineExportPlan({
    videoClips: [{ assetId: 'a', inPoint: 0, outPoint: 2 }],
    audioClips: [{ assetId: 'music', inPoint: 0, outPoint: 2, fadeIn: 1.5, fadeOut: 1 }],
    assetDurations: { a: 2, music: 2 }
  }), /cannot overlap beyond/i);
});

test('captions are validated and sorted by start time', () => {
  const plan = buildTimelineExportPlan({
    videoClips: baseVideo, assetDurations: durations,
    captionCues: [
      { startMs: 2000, endMs: 2500, text: 'দ্বিতীয়' },
      { startMs: 0, endMs: 1000, text: 'প্রথম' }
    ]
  });
  assert.deepEqual(plan.cues.map(cue => cue.text), ['প্রথম', 'দ্বিতীয়']);
  assert.throws(() => buildTimelineExportPlan({
    videoClips: baseVideo, assetDurations: durations,
    captionCues: [{ startMs: 1000, endMs: 1000, text: 'bad' }]
  }), /invalid timing/i);
  assert.throws(() => buildTimelineExportPlan({
    videoClips: baseVideo, assetDurations: durations,
    captionCues: [{ startMs: 0, endMs: 100, text: ' ' }]
  }), /cannot be empty/i);
});

test('frame resolver returns the active base clip and source timestamp across cuts', () => {
  const plan = buildTimelineExportPlan({ videoClips: baseVideo, assetDurations: durations });
  const first = resolveTimelineFrame(plan, 1.5);
  const second = resolveTimelineFrame(plan, 2.5);
  assert.equal(first.base.id, 'a1');
  assert.equal(first.base.sourceTime, 2.5);
  assert.equal(second.base.id, 'a2');
  assert.equal(second.base.sourceTime, 0.5);
  assert.throws(() => resolveTimelineFrame(plan, 4), /outside the timeline/i);
});

test('frame resolver computes overlay source time, progress and keyframe transform', () => {
  const plan = buildTimelineExportPlan({
    videoClips: baseVideo,
    overlayClips: [{
      id: 'ov1', assetId: 'overlay', timelineStart: 1,
      keyframes: [
        { at: 0, x: 10, y: 10, width: 20, opacity: 0, easing: 'linear' },
        { at: 1, x: 50, y: 30, width: 40, opacity: 1, easing: 'linear' }
      ]
    }],
    assetDurations: durations
  });
  const frame = resolveTimelineFrame(plan, 1.5);
  assert.equal(frame.overlays.length, 1);
  assert.equal(frame.overlays[0].sourceTime, 0.5);
  assert.equal(frame.overlays[0].progress, 0.25);
  assert.equal(frame.overlays[0].transform.x, 20);
  assert.equal(frame.overlays[0].transform.opacity, 0.25);
});

test('overlay keyframe normalization is shared, bounded, ordered and strict', () => {
  const fallback = normalizeOverlayKeyframes({ x: 10, y: 20, width: 30, opacity: 0.5, endX: 90 });
  assert.equal(fallback.length, 2);
  assert.deepEqual([fallback[0].x, fallback[1].x], [10, 90]);
  const normalized = normalizeOverlayKeyframes({
    keyframes: [
      { at: 1, x: 90, y: 80, width: 50, opacity: 1 },
      { at: 0, x: 10, y: 20, width: 20, opacity: 0 }
    ]
  });
  assert.deepEqual(normalized.map(frame => frame.at), [0, 1]);
  assert.throws(() => normalizeOverlayKeyframes({ keyframes: [{ at: 0.5 }, { at: 0.5 }] }), /unique/i);
  assert.throws(() => normalizeOverlayKeyframes({ keyframes: Array.from({ length: 101 }, (_, index) => ({ at: index / 100 })) }), /at most 100/i);
  assert.throws(() => normalizeOverlayKeyframes({ keyframes: [{ at: NaN }, { at: 1 }] }), /finite number/i);
});

test('overlay keyframe interpolation supports easing and clamps progress', () => {
  const frames = [
    { at: 0, x: 0, y: 0, width: 20, opacity: 0, easing: 'ease-in' },
    { at: 1, x: 100, y: 100, width: 60, opacity: 1, easing: 'linear' }
  ];
  assert.equal(interpolateOverlayTransform(frames, 0.5).x, 25);
  assert.equal(interpolateOverlayTransform(frames, -1).x, 0);
  assert.equal(interpolateOverlayTransform(frames, 2).x, 100);
});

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
  constructor(sampleRate = 4) { this.sampleRate = sampleRate; }
  createBuffer(channels, length, rate) { return new FakeAudioBuffer(channels, length, rate); }
}

test('audio mixer aligns source audio and imported clips into the timeline buffer', () => {
  const plan = buildTimelineExportPlan({
    videoClips: [{ id: 'v1', assetId: 'a', inPoint: 1, outPoint: 4 }],
    audioClips: [{ id: 'm1', assetId: 'music', inPoint: 1, outPoint: 3, timelineStart: 1, gain: 0.5 }],
    assetDurations: { a: 4, music: 3 }
  });
  const source = new FakeAudioBuffer(1, 16, 4);
  source.data[0].fill(0.25);
  const music = new FakeAudioBuffer(1, 12, 4);
  music.data[0].fill(0.5);
  const result = mixTimelineAudio({
    plan, decodedAudio: { a: source, music },
    audioContext: new FakeAudioContext(4), outputChannels: 2
  });
  assert.equal(result.audioBuffer.length, 12);
  assert.equal(result.segmentsMixed, 2);
  assert.equal(result.audioBuffer.getChannelData(0)[0], 0.25);
  assert.equal(result.audioBuffer.getChannelData(0)[4], 0.25 + 0.25);
  assert.equal(result.audioBuffer.getChannelData(1)[4], 0.25 + 0.25);
});

test('audio mixer applies a bounded peak limiter instead of clipping summed tracks', () => {
  const plan = buildTimelineExportPlan({
    videoClips: [{ assetId: 'a', inPoint: 0, outPoint: 2 }],
    audioClips: [{ assetId: 'music', inPoint: 0, outPoint: 2, timelineStart: 0, gain: 2 }],
    assetDurations: { a: 2, music: 2 }
  });
  const loud = new FakeAudioBuffer(1, 8, 4);
  loud.data[0].fill(0.8);
  const result = mixTimelineAudio({
    plan, decodedAudio: { a: loud, music: loud },
    audioContext: new FakeAudioContext(4), limiterCeiling: 0.9
  });
  assert.ok(result.limiterGain < 1);
  assert.ok(result.audioBuffer.getChannelData(0)[0] <= 0.9);
});

test('audio mixer fails closed when a required source is missing or sample rates differ', () => {
  const plan = buildTimelineExportPlan({
    videoClips: [{ assetId: 'a', inPoint: 0, outPoint: 2 }],
    assetDurations: { a: 2 }
  });
  assert.throws(() => mixTimelineAudio({
    plan, decodedAudio: {}, audioContext: new FakeAudioContext(4)
  }), /missing for source asset/i);
  const wrongRate = new FakeAudioBuffer(1, 8, 8);
  assert.throws(() => mixTimelineAudio({
    plan, decodedAudio: { a: wrongRate }, audioContext: new FakeAudioContext(4)
  }), /sample rate/i);
});

test('caption timestamps strictly parse and round-trip SRT millisecond precision', () => {
  assert.equal(parseCaptionTimestamp('00:00:01.5'), 1500);
  assert.equal(parseCaptionTimestamp('00:00:01,05'), 1050);
  assert.equal(parseCaptionTimestamp('123:59:59.999'), 446399999);
  assert.equal(parseCaptionTimestamp('00:60:00'), null);
  assert.equal(parseCaptionTimestamp('00:00:60'), null);
  assert.equal(parseCaptionTimestamp('1.5:00:00'), null);
  assert.equal(parseCaptionTimestamp('00:00.5:00'), null);
  assert.equal(parseCaptionTimestamp('00:00:01.1234'), null);
  assert.equal(parseCaptionTimestamp('999999999999999999999:00:00'), null);
  assert.equal(formatSrtTimestamp(3661007), '01:01:01,007');
  assert.throws(() => formatSrtTimestamp(-1), /non-negative safe integer/i);
});

test('SRT serialization preserves Bengali Unicode and multiline cue text while validating every cue', () => {
  const output = serializeSrt([
    { start: '00:00:00.000', end: '00:00:02.500', text: 'বাংলা যুক্তাক্ষর\r\nদ্বিতীয় লাইন' },
    { start: '00:00:02,500', end: '00:00:03,000', text: 'শেষ' }
  ]);
  assert.ok(output.startsWith('\\uFEFF1\\r\\n00:00:00,000 --> 00:00:02,500\\r\\nবাংলা যুক্তাক্ষর\\nদ্বিতীয় লাইন'));
  assert.ok(output.includes('2\\r\\n00:00:02,500 --> 00:00:03,000\\r\\nশেষ'));
  assert.throws(() => serializeSrt([]), /at least one caption cue/i);
  assert.throws(() => serializeSrt([{ start: '00:60:00', end: '00:60:01', text: 'ভুল সময়' }]), /invalid timing/i);
  assert.throws(() => serializeSrt([{ start: '00:00:02', end: '00:00:01', text: 'উল্টো' }]), /invalid timing/i);
  assert.throws(() => serializeSrt([{ start: '00:00:00', end: '00:00:01', text: '   ' }]), /invalid timing/i);
});

test('caption wrapping preserves grapheme clusters and breaks overlong words', () => {
  const context = { measureText: text => ({ width: Array.from(text).length * 10 }) };
  const lines = wrapCaptionText(context, 'বাংলা লেখা অনেক বড়', 60, 'bn');
  assert.ok(lines.length > 1);
  assert.ok(lines.every(line => line.length > 0));
  const longWord = wrapCaptionText(context, 'ক্ষত্রিয়জ্ঞ', 20, 'bn');
  assert.ok(longWord.length > 1);
});


test('Bengali grapheme fallback keeps ZWNJ conjunct sequences intact', () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Segmenter');
  try {
    Object.defineProperty(Intl, 'Segmenter', { configurable: true, writable: true, value: undefined });
    const context = { measureText: text => ({ width: Array.from(text).length * 10 }) };
    const lines = wrapCaptionText(context, 'ক্‌ষ', 10, 'bn');
    assert.deepEqual(lines, ['ক্‌ষ']);
  } finally {
    if (descriptor) Object.defineProperty(Intl, 'Segmenter', descriptor);
  }
});

test('Bengali grapheme fallback keeps virama conjuncts intact without Intl.Segmenter', () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Segmenter');
  try {
    Object.defineProperty(Intl, 'Segmenter', { configurable: true, writable: true, value: undefined });
    const context = { measureText: text => ({ width: Array.from(text).length * 10 }) };
    const lines = wrapCaptionText(context, 'ক্ষত্রিয়জ্ঞ', 20, 'bn');
    assert.ok(lines.includes('ক্ষ'));
    assert.ok(lines.includes('জ্ঞ'));
    assert.ok(lines.length > 1);
  } finally {
    if (descriptor) Object.defineProperty(Intl, 'Segmenter', descriptor);
  }
});

test('canvas compositor draws base frame, overlays and active Bengali captions', () => {
  const calls = [];
  const context = {
    save() {}, restore() {},
    fillRect(...args) { calls.push(['fillRect', ...args]); },
    drawImage(...args) { calls.push(['drawImage', ...args]); },
    fillText(...args) { calls.push(['fillText', ...args]); },
    measureText(text) { return { width: text.length * 10 }; }
  };
  const base = { videoWidth: 640, videoHeight: 360 };
  const overlay = { videoWidth: 320, videoHeight: 180 };
  const frame = {
    base: { fadeIn: 0, fadeOut: 0, duration: 2, localTime: 1, effect: 'none' },
    overlays: [{ id: 'ov', transform: { x: 10, y: 10, width: 20, opacity: 1 } }],
    captions: [{ text: 'বাংলা ঠিক আছে' }]
  };
  drawTimelineFrame({
    context, width: 1280, height: 720, frame, baseMedia: base,
    overlayMedia: new Map([['ov', overlay]])
  });
  assert.ok(calls.some(call => call[0] === 'drawImage'));
  assert.ok(calls.some(call => call[0] === 'fillText'));
});

test('canvas compositor accepts decoded VideoSample objects and honors rotation-aware drawing APIs', () => {
  const calls = [];
  const context = {
    save() {}, restore() {},
    fillRect(...args) { calls.push(['fillRect', ...args]); },
    drawImage(...args) { calls.push(['drawImage', ...args]); },
    fillText(...args) { calls.push(['fillText', ...args]); },
    measureText(text) { return { width: text.length * 10 }; }
  };
  const baseSample = {
    displayWidth: 360, displayHeight: 640,
    drawWithFit(ctx, options) { calls.push(['base-sample', options.fit]); }
  };
  const overlaySample = {
    displayWidth: 320, displayHeight: 180,
    draw(ctx, x, y, width, height) { calls.push(['overlay-sample', x, y, width, height]); }
  };
  drawTimelineFrame({
    context, width: 1280, height: 720,
    frame: {
      base: { fadeIn: 0, fadeOut: 0, duration: 2, localTime: 1, effect: 'none' },
      overlays: [{ id: 'ov', transform: { x: 10, y: 10, width: 20, opacity: 1 } }],
      captions: []
    },
    baseMedia: baseSample,
    overlayMedia: new Map([['ov', overlaySample]])
  });
  assert.ok(calls.some(call => call[0] === 'base-sample' && call[1] === 'contain'));
  assert.ok(calls.some(call => call[0] === 'overlay-sample'));
});
