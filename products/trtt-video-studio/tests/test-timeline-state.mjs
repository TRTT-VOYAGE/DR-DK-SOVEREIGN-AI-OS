import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TIMELINE_STATE_VERSION,
  createTimelineDocument,
  createTimelineHistory,
  validateTimelineDocument,
  applyTimelineCommand
} from '../prototype/timeline-state.mjs';

const initial = {
  clips: [{ id: 'v1', assetId: 'video-1', name: 'A', track: 'A', inPoint: 0, outPoint: 8 },
    { id: 'v2', assetId: 'video-2', name: 'B', track: 'A', inPoint: 1, outPoint: 5 },
    { id: 'ov1', assetId: 'video-3', name: 'Overlay', track: 'B', inPoint: 0, outPoint: 2, timelineStart: 3 }],
  audioClips: [{ id: 'a1', assetId: 'audio-1', timelineStart: 2, inPoint: 1, outPoint: 4, gain: 0.8 }],
  cues: [{ id: 'c1', start: '00:00:01.000', end: '00:00:02.000', text: 'বাংলা' }]
};

test('timeline state exposes a versioned independent domain model', () => {
  assert.equal(TIMELINE_STATE_VERSION, '1.0.0');
  assert.deepEqual(createTimelineDocument(initial), { version: 1, ...initial });
});

test('timeline document rejects duplicate ids across all lanes', () => {
  assert.throws(() => createTimelineDocument({ ...initial, audioClips: [{ ...initial.audioClips[0], id: 'v1' }] }), /ids must be unique/i);
});

test('timeline document validates clip tracks, trims, offsets and audio gain', () => {
  assert.throws(() => createTimelineDocument({ ...initial, clips: [{ ...initial.clips[0], track: 'C' }] }), /track must be A or B/i);
  assert.throws(() => createTimelineDocument({ ...initial, clips: [{ ...initial.clips[0], inPoint: 4, outPoint: 4 }] }), /source out must be after/i);
  assert.throws(() => createTimelineDocument({ ...initial, audioClips: [{ ...initial.audioClips[0], timelineStart: -1 }] }), /timeline start/i);
  assert.throws(() => createTimelineDocument({ ...initial, audioClips: [{ ...initial.audioClips[0], gain: 3 }] }), /gain/i);
});

test('audio timeline state validates non-negative fades and trimmed duration bounds', () => {
  assert.throws(() => createTimelineDocument({
    ...initial,
    audioClips: [{ ...initial.audioClips[0], fadeIn: -0.1 }]
  }), /audio fade-in/i);
  assert.throws(() => createTimelineDocument({
    ...initial,
    audioClips: [{ ...initial.audioClips[0], fadeIn: 2, fadeOut: 2 }]
  }), /cannot overlap beyond/i);
  const history = createTimelineHistory(initial);
  applyTimelineCommand(history, {
    type: 'audio.update',
    payload: { id: 'a1', patch: { fadeIn: 0.5, fadeOut: 0.5 } }
  });
  assert.deepEqual(
    [history.snapshot().audioClips[0].fadeIn, history.snapshot().audioClips[0].fadeOut],
    [0.5, 0.5]
  );
});

test('video clip effect stacks are bounded, unique and restricted to supported effects', () => {
  assert.throws(() => createTimelineDocument({
    clips: [{ id: 'fx', assetId: 'video-fx', track: 'A', effects: 'mono' }]
  }), /effects must be an array/i);
  assert.throws(() => createTimelineDocument({
    clips: [{ id: 'fx', assetId: 'video-fx', track: 'A', effects: ['mono', 'mono'] }]
  }), /cannot contain duplicates/i);
  assert.throws(() => createTimelineDocument({
    clips: [{ id: 'fx', assetId: 'video-fx', track: 'A', effects: ['unknown'] }]
  }), /unsupported effect/i);
  assert.throws(() => createTimelineDocument({
    clips: [{ id: 'fx', assetId: 'video-fx', track: 'A', effects: ['mono', 'warm', 'cool', 'vivid', 'soft', 'mono', 'warm', 'cool', 'soft'] }]
  }), /at most 8/i);
  const history = createTimelineHistory({ clips: [{ id: 'fx', assetId: 'video-fx', track: 'A' }] });
  applyTimelineCommand(history, {
    type: 'clip.update',
    payload: { id: 'fx', patch: { effects: ['warm', 'vivid'] } }
  });
  assert.deepEqual(history.snapshot().clips[0].effects, ['warm', 'vivid']);
});

test('timeline state validates ordered Video B keyframe curves and rejects unsafe values', () => {
  const overlay = { id: 'motion', assetId: 'video-motion', track: 'B', inPoint: 0, outPoint: 2,
    keyframes: [
      { at: 0, x: 10, y: 10, width: 20, opacity: 1, easing: 'ease-in' },
      { at: 1, x: 90, y: 90, width: 80, opacity: 0, easing: 'linear' }
    ] };
  assert.equal(createTimelineDocument({ clips: [overlay] }).clips[0].keyframes.length, 2);
  assert.throws(() => createTimelineDocument({ clips: [{ ...overlay, track: 'A' }] }), /only supported on Video B/i);
  assert.throws(() => createTimelineDocument({ clips: [{ ...overlay, keyframes: [overlay.keyframes[0]] }] }), /between 2 and 100/i);
  assert.throws(() => createTimelineDocument({ clips: [{ ...overlay, keyframes: [overlay.keyframes[1], overlay.keyframes[0]] }] }), /ordered and unique/i);
  assert.throws(() => createTimelineDocument({ clips: [{ ...overlay, keyframes: [{ ...overlay.keyframes[0], x: 101 }, overlay.keyframes[1]] }] }), /outside supported bounds/i);
  assert.throws(() => createTimelineDocument({ clips: [{ ...overlay, keyframes: [{ ...overlay.keyframes[0], easing: 'bounce' }, overlay.keyframes[1]] }] }), /easing is unsupported/i);
  const history = createTimelineHistory({ clips: [overlay] });
  assert.throws(() => applyTimelineCommand(history, {
    type: 'clip.update', payload: { id: 'motion', patch: { keyframes: [overlay.keyframes[0], overlay.keyframes[0]] } }
  }), /ordered and unique/i);
  assert.equal(history.snapshot().clips[0].keyframes[1].at, 1);
});

test('clip update supports source trims, track assignment and timeline offsets atomically', () => {
  const history = createTimelineHistory(initial);
  const next = applyTimelineCommand(history, { type: 'clip.update', payload: { id: 'ov1', patch: { inPoint: 0.5, outPoint: 1.5, timelineStart: 4 } } });
  assert.equal(next.clips[2].inPoint, 0.5);
  assert.equal(next.clips[2].timelineStart, 4);
  assert.equal(history.undoLabel, 'clip.update');
});

test('clip add, remove and reorder operate on stable ids within a track', () => {
  const history = createTimelineHistory(initial);
  applyTimelineCommand(history, { type: 'clip.reorder', payload: { id: 'v2', toIndex: 0 } });
  assert.deepEqual(history.snapshot().clips.filter(c => c.track === 'A').map(c => c.id), ['v2', 'v1']);
  applyTimelineCommand(history, { type: 'clip.add', payload: { clip: { id: 'v3', assetId: 'video-4', track: 'A', inPoint: 0, outPoint: 2 } } });
  applyTimelineCommand(history, { type: 'clip.remove', payload: { id: 'v3' } });
  assert.equal(history.snapshot().clips.length, 3);
});

test('audio clips support add, trim, offset, gain and removal', () => {
  const history = createTimelineHistory(initial);
  applyTimelineCommand(history, { type: 'audio.add', payload: { clip: { id: 'a2', assetId: 'audio-2', timelineStart: 0, inPoint: 0, outPoint: 3, gain: 1 } } });
  applyTimelineCommand(history, { type: 'audio.update', payload: { id: 'a2', patch: { timelineStart: 5, inPoint: 0.5, outPoint: 2.5, gain: 0.5 } } });
  const audio = history.snapshot().audioClips[1];
  assert.deepEqual([audio.timelineStart, audio.inPoint, audio.outPoint, audio.gain], [5, 0.5, 2.5, 0.5]);
  applyTimelineCommand(history, { type: 'audio.remove', payload: { id: 'a2' } });
  assert.equal(history.snapshot().audioClips.length, 1);
});

test('caption commands add, edit and remove caption cues', () => {
  const history = createTimelineHistory(initial);
  applyTimelineCommand(history, { type: 'caption.add', payload: { cue: { id: 'c2', start: '00:00:02.000', end: '00:00:03.000', text: 'নতুন' } } });
  applyTimelineCommand(history, { type: 'caption.update', payload: { id: 'c2', patch: { text: 'সংশোধিত' } } });
  assert.equal(history.snapshot().cues[1].text, 'সংশোধিত');
  applyTimelineCommand(history, { type: 'caption.remove', payload: { id: 'c2' } });
  assert.equal(history.snapshot().cues.length, 1);
});

test('undo and redo restore complete atomic timeline snapshots', () => {
  const history = createTimelineHistory(initial);
  applyTimelineCommand(history, { type: 'clip.update', payload: { id: 'v1', patch: { inPoint: 1 } } });
  applyTimelineCommand(history, { type: 'audio.update', payload: { id: 'a1', patch: { gain: 0.4 } } });
  assert.equal(history.snapshot().clips[0].inPoint, 1);
  assert.equal(history.undo().audioClips[0].gain, 0.8);
  assert.equal(history.undo().clips[0].inPoint, 0);
  assert.equal(history.redo().clips[0].inPoint, 1);
  assert.equal(history.redo().audioClips[0].gain, 0.4);
});

test('failed commands are atomic and do not enter undo history', () => {
  const history = createTimelineHistory(initial);
  assert.throws(() => applyTimelineCommand(history, { type: 'clip.update', payload: { id: 'v1', patch: { outPoint: -2 } } }));
  assert.deepEqual(history.snapshot(), { version: 1, ...initial });
  assert.equal(history.canUndo, false);
});

test('new edits clear redo history and bounded history evicts oldest snapshots', () => {
  const history = createTimelineHistory(initial, { limit: 2 });
  applyTimelineCommand(history, { type: 'clip.update', payload: { id: 'v1', patch: { inPoint: 1 } } });
  applyTimelineCommand(history, { type: 'clip.update', payload: { id: 'v1', patch: { inPoint: 2 } } });
  applyTimelineCommand(history, { type: 'clip.update', payload: { id: 'v1', patch: { inPoint: 3 } } });
  assert.equal(history.undoDepth, 2);
  history.undo();
  applyTimelineCommand(history, { type: 'clip.update', payload: { id: 'v1', patch: { inPoint: 4 } } });
  assert.equal(history.canRedo, false);
  assert.throws(() => createTimelineHistory(initial, { limit: 0 }), /history limit/i);
});

test('timeline replacement and clear are single undoable transactions', () => {
  const history = createTimelineHistory(initial);
  applyTimelineCommand(history, { type: 'timeline.clear' });
  assert.deepEqual(history.snapshot(), { version: 1, clips: [], audioClips: [], cues: [] });
  history.undo();
  assert.equal(history.snapshot().clips.length, 3);
  applyTimelineCommand(history, { type: 'timeline.replace', payload: { document: { clips: [], audioClips: [], cues: [] } } });
  assert.equal(history.snapshot().clips.length, 0);
});

test('transactions reject async mutations to preserve deterministic atomicity', () => {
  const history = createTimelineHistory(initial);
  assert.throws(() => history.commit('async', async draft => { draft.clips = []; }), /synchronous and atomic/i);
});

test('timeline snapshots are isolated from caller mutation', () => {
  const history = createTimelineHistory(initial);
  const snapshot = history.snapshot();
  snapshot.clips[0].inPoint = 99;
  assert.equal(history.snapshot().clips[0].inPoint, 0);
});


test('timeline document enforces bounded clip, audio and caption payload sizes', () => {
  const tooManyClips = Array.from({ length: 501 }, (_, index) => ({
    id: 'v-' + index, assetId: 'asset-' + index, track: 'A', inPoint: 0, outPoint: 1
  }));
  assert.throws(() => createTimelineDocument({ clips: tooManyClips }), /video clip limit/i);
  const tooManyAudio = Array.from({ length: 501 }, (_, index) => ({
    id: 'a-' + index, assetId: 'audio-' + index, inPoint: 0, outPoint: 1, gain: 1
  }));
  assert.throws(() => createTimelineDocument({ audioClips: tooManyAudio }), /audio clip limit/i);
  const tooManyCaptions = Array.from({ length: 5001 }, (_, index) => ({
    id: 'c-' + index, start: '00:00:00.000', end: '00:00:01.000', text: ''
  }));
  assert.throws(() => createTimelineDocument({ cues: tooManyCaptions }), /caption limit/i);
  assert.throws(() => createTimelineDocument({
    cues: [{ id: 'long', start: '', end: '', text: 'x'.repeat(10001) }]
  }), /text length limit/i);
});

test('mixed-lane reorder preserves the other lane and exactly matches requested lane order', () => {
  const clips = [];
  for (let index = 0; index < 12; index += 1) {
    clips.push({
      id: 'a' + index, assetId: 'asset-a' + index, track: 'A',
      inPoint: 0, outPoint: 1
    });
    clips.push({
      id: 'b' + index, assetId: 'asset-b' + index, track: 'B',
      inPoint: 0, outPoint: 1
    });
  }
  const history = createTimelineHistory({ clips });
  let seed = 0x12345678;
  const random = max => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed % max;
  };
  for (let iteration = 0; iteration < 80; iteration += 1) {
    const lane = iteration % 2 === 0 ? 'A' : 'B';
    const before = history.snapshot().clips.filter(clip => clip.track === lane).map(clip => clip.id);
    const untouchedBefore = history.snapshot().clips.filter(clip => clip.track !== lane).map(clip => clip.id);
    const from = random(before.length);
    const to = random(before.length);
    const [moved] = before.splice(from, 1);
    before.splice(to, 0, moved);
    applyTimelineCommand(history, {
      type: 'clip.reorder',
      payload: { id: moved, toIndex: to }
    });
    const after = history.snapshot();
    assert.deepEqual(after.clips.filter(clip => clip.track === lane).map(clip => clip.id), before);
    assert.deepEqual(after.clips.filter(clip => clip.track !== lane).map(clip => clip.id), untouchedBefore);
  }
});

test('invalid clip reorder leaves both document and history unchanged', () => {
  const history = createTimelineHistory(initial);
  const before = history.snapshot();
  assert.throws(() => applyTimelineCommand(history, {
    type: 'clip.reorder', payload: { id: 'v1', toIndex: 99 }
  }), /outside its track/i);
  assert.deepEqual(history.snapshot(), before);
  assert.equal(history.canUndo, false);
});
