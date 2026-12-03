/**
 * TRTT Video Studio — transactional, deterministic timeline state.
 * This module is UI- and media-decoder-independent. It owns edit decisions,
 * command validation, bounded undo/redo history, and stable clip identity.
 */
export const TIMELINE_STATE_VERSION = '1.0.0';
export const TIMELINE_LIMITS = Object.freeze({ videoClips: 500, audioClips: 500, captions: 5000, captionTextCharacters: 10000 });

const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
const finite = (value, label, min = 0) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number < min) throw new RangeError(label + ' must be a finite number >= ' + min + '.');
  return number;
};
const requiredId = (value, label) => {
  if (typeof value !== 'string' || !value.trim() || value.length > 160) throw new TypeError(label + ' requires a non-empty id (max 160 characters).');
  return value;
};
const findById = (items, id, label) => {
  const index = items.findIndex(item => item.id === id);
  if (index < 0) throw new RangeError(label + ' not found: ' + id);
  return index;
};

export function createTimelineDocument(value = {}) {
  const document = {
    version: 1,
    clips: Array.isArray(value.clips) ? clone(value.clips) : [],
    audioClips: Array.isArray(value.audioClips) ? clone(value.audioClips) : [],
    cues: Array.isArray(value.cues) ? clone(value.cues) : []
  };
  validateTimelineDocument(document);
  return document;
}

export function validateTimelineDocument(document) {
  if (!document || typeof document !== 'object' || document.version !== 1) throw new TypeError('A version 1 timeline document is required.');
  for (const key of ['clips', 'audioClips', 'cues']) if (!Array.isArray(document[key])) throw new TypeError('Timeline ' + key + ' must be an array.');
  if (document.clips.length > TIMELINE_LIMITS.videoClips) throw new RangeError('Timeline exceeds the video clip limit.');
  if (document.audioClips.length > TIMELINE_LIMITS.audioClips) throw new RangeError('Timeline exceeds the audio clip limit.');
  if (document.cues.length > TIMELINE_LIMITS.captions) throw new RangeError('Timeline exceeds the caption limit.');
  const ids = new Set();
  const register = (item, label) => {
    const id = requiredId(item?.id, label);
    if (ids.has(id)) throw new RangeError('Timeline item ids must be unique; duplicate id: ' + id + '.');
    ids.add(id);
  };
  document.clips.forEach((clip, index) => {
    register(clip, 'Video clip ' + (index + 1));
    if (typeof clip.assetId !== 'string' || !clip.assetId) throw new TypeError('Video clip ' + (index + 1) + ' requires an asset id.');
    if (clip.effects != null) {
      if (!Array.isArray(clip.effects)) throw new TypeError('Video clip effects must be an array.');
      if (clip.effects.length > 8) throw new RangeError('A video clip may contain at most 8 effects.');
      const allowedEffects = new Set(['mono', 'warm', 'cool', 'vivid', 'soft']);
      const seenEffects = new Set();
      for (const effect of clip.effects) {
        if (!allowedEffects.has(effect)) throw new RangeError('Video clip contains an unsupported effect.');
        if (seenEffects.has(effect)) throw new RangeError('Video clip effects cannot contain duplicates.');
        seenEffects.add(effect);
      }
    }
    if (clip.effect != null && !['none', 'mono', 'warm', 'cool', 'vivid', 'soft'].includes(clip.effect)) {
      throw new RangeError('Video clip contains an unsupported legacy effect.');
    }
    if (clip.track !== 'A' && clip.track !== 'B') throw new RangeError('Video clip track must be A or B.');
    if (clip.keyframes != null) {
      if (clip.track !== 'B') throw new RangeError('Motion keyframes are only supported on Video B overlays.');
      if (!Array.isArray(clip.keyframes) || clip.keyframes.length < 2 || clip.keyframes.length > 100) {
        throw new RangeError('Overlay keyframes must contain between 2 and 100 entries.');
      }
      let previousAt = -1;
      for (let frameIndex = 0; frameIndex < clip.keyframes.length; frameIndex += 1) {
        const frame = clip.keyframes[frameIndex];
        if (!frame || typeof frame !== 'object') throw new TypeError('Overlay keyframe entries must be objects.');
        const at = Number(frame.at);
        const x = Number(frame.x ?? 72);
        const y = Number(frame.y ?? 8);
        const width = Number(frame.width ?? 24);
        const opacity = Number(frame.opacity ?? 1);
        if (!Number.isFinite(at) || at < 0 || at > 1 || at <= previousAt) {
          throw new RangeError('Overlay keyframe positions must be finite, ordered and unique within [0, 1].');
        }
        if (!Number.isFinite(x) || x < 0 || x > 100 ||
            !Number.isFinite(y) || y < 0 || y > 100 ||
            !Number.isFinite(width) || width < 5 || width > 100 ||
            !Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
          throw new RangeError('Overlay keyframe transforms are outside supported bounds.');
        }
        if (frame.easing != null && !['linear', 'ease-in', 'ease-out', 'ease-in-out'].includes(frame.easing)) {
          throw new RangeError('Overlay keyframe easing is unsupported.');
        }
        previousAt = at;
      }
    }
    const sourceIn = finite(clip.inPoint ?? 0, 'Video clip source in');
    if (clip.outPoint != null && finite(clip.outPoint, 'Video clip source out') <= sourceIn) throw new RangeError('Video clip source out must be after source in.');
    finite(clip.timelineStart ?? 0, 'Video clip timeline start');
  });
  document.audioClips.forEach((clip, index) => {
    register(clip, 'Audio clip ' + (index + 1));
    if (typeof clip.assetId !== 'string' || !clip.assetId) throw new TypeError('Audio clip ' + (index + 1) + ' requires an asset id.');
    finite(clip.timelineStart ?? 0, 'Audio timeline start');
    const sourceIn = finite(clip.inPoint ?? 0, 'Audio source in');
    if (clip.outPoint != null && finite(clip.outPoint, 'Audio source out') <= sourceIn) throw new RangeError('Audio source out must be after source in.');
    const gain = Number(clip.gain ?? 1);
    if (!Number.isFinite(gain) || gain < 0 || gain > 2) throw new RangeError('Audio gain must be between 0 and 2.');
    const fadeIn = finite(clip.fadeIn ?? 0, 'Audio fade-in');
    const fadeOut = finite(clip.fadeOut ?? 0, 'Audio fade-out');
    if (clip.outPoint != null && fadeIn + fadeOut > Number(clip.outPoint) - sourceIn + 1e-9) {
      throw new RangeError('Audio fades cannot overlap beyond the trimmed clip duration.');
    }
  });
  document.cues.forEach((cue, index) => {
    register(cue, 'Caption ' + (index + 1));
    if (typeof cue.text !== 'string') throw new TypeError('Caption ' + (index + 1) + ' text must be a string.');
    if (cue.text.length > TIMELINE_LIMITS.captionTextCharacters) throw new RangeError('Caption ' + (index + 1) + ' exceeds the text length limit.');
  });
  return document;
}

function applyCommand(document, command) {
  if (!command || typeof command.type !== 'string') throw new TypeError('A timeline command type is required.');
  const payload = command.payload ?? {};
  switch (command.type) {
    case 'clip.add': {
      const clip = clone(payload.clip);
      if (!clip || typeof clip !== 'object') throw new TypeError('clip.add requires a clip.');
      document.clips.push(clip);
      break;
    }
    case 'clip.update': {
      const index = findById(document.clips, requiredId(payload.id, 'clip.update'), 'Video clip');
      document.clips[index] = { ...document.clips[index], ...clone(payload.patch ?? {}), id: document.clips[index].id };
      break;
    }
    case 'clip.remove': {
      document.clips.splice(findById(document.clips, requiredId(payload.id, 'clip.remove'), 'Video clip'), 1);
      break;
    }
    case 'clip.reorder': {
      const from = findById(document.clips, requiredId(payload.id, 'clip.reorder'), 'Video clip');
      const clip = document.clips[from];
      const lane = document.clips.map((item, index) => ({ item, index })).filter(entry => entry.item.track === clip.track);
      const lanePosition = lane.findIndex(entry => entry.index === from);
      const toPosition = Number(payload.toIndex);
      if (!Number.isInteger(toPosition) || toPosition < 0 || toPosition >= lane.length) throw new RangeError('Target clip index is outside its track.');
      if (lanePosition !== toPosition) {
        const [moved] = document.clips.splice(from, 1);
        const remainingLane = document.clips.map((item, index) => ({ item, index })).filter(entry => entry.item.track === clip.track);
        const target = toPosition < remainingLane.length
          ? remainingLane[toPosition].index
          : (remainingLane.length ? remainingLane[remainingLane.length - 1].index + 1 : document.clips.length);
        document.clips.splice(target, 0, moved);
      }
      break;
    }
    case 'audio.add': {
      const clip = clone(payload.clip);
      if (!clip || typeof clip !== 'object') throw new TypeError('audio.add requires a clip.');
      document.audioClips.push(clip);
      break;
    }
    case 'audio.update': {
      const index = findById(document.audioClips, requiredId(payload.id, 'audio.update'), 'Audio clip');
      document.audioClips[index] = { ...document.audioClips[index], ...clone(payload.patch ?? {}), id: document.audioClips[index].id };
      break;
    }
    case 'audio.remove': {
      document.audioClips.splice(findById(document.audioClips, requiredId(payload.id, 'audio.remove'), 'Audio clip'), 1);
      break;
    }
    case 'caption.add': {
      const cue = clone(payload.cue);
      if (!cue || typeof cue !== 'object') throw new TypeError('caption.add requires a cue.');
      document.cues.push(cue);
      break;
    }
    case 'caption.update': {
      const index = findById(document.cues, requiredId(payload.id, 'caption.update'), 'Caption');
      document.cues[index] = { ...document.cues[index], ...clone(payload.patch ?? {}), id: document.cues[index].id };
      break;
    }
    case 'caption.remove': {
      document.cues.splice(findById(document.cues, requiredId(payload.id, 'caption.remove'), 'Caption'), 1);
      break;
    }
    case 'timeline.clear':
      document.clips = [];
      document.audioClips = [];
      document.cues = [];
      break;
    case 'timeline.replace': {
      const replacement = createTimelineDocument(payload.document);
      document.version = replacement.version;
      document.clips = replacement.clips;
      document.audioClips = replacement.audioClips;
      document.cues = replacement.cues;
      break;
    }
    default:
      throw new RangeError('Unsupported timeline command: ' + command.type);
  }
  return document;
}

export function createTimelineHistory(initialDocument = {}, { limit = 100 } = {}) {
  const maxHistory = Number(limit);
  if (!Number.isInteger(maxHistory) || maxHistory < 1 || maxHistory > 1000) throw new RangeError('Timeline history limit must be an integer from 1 to 1000.');
  let current = createTimelineDocument(initialDocument);
  const undoStack = [];
  const redoStack = [];
  const snapshot = () => clone(current);
  const commit = (label, updater) => {
    if (typeof updater !== 'function') throw new TypeError('A timeline transaction requires an updater function.');
    const draft = snapshot();
    const result = updater(draft);
    if (result && typeof result.then === 'function') throw new TypeError('Timeline transactions must be synchronous and atomic.');
    validateTimelineDocument(draft);
    if (JSON.stringify(draft) === JSON.stringify(current)) return snapshot();
    undoStack.push({ label: String(label || 'Edit timeline'), document: current });
    if (undoStack.length > maxHistory) undoStack.shift();
    current = clone(draft);
    redoStack.length = 0;
    return snapshot();
  };
  return Object.freeze({
    snapshot,
    commit,
    undo() {
      if (!undoStack.length) return null;
      redoStack.push(current);
      current = undoStack.pop().document;
      return snapshot();
    },
    redo() {
      if (!redoStack.length) return null;
      undoStack.push({ label: 'Redo', document: current });
      if (undoStack.length > maxHistory) undoStack.shift();
      current = redoStack.pop();
      return snapshot();
    },
    get canUndo() { return undoStack.length > 0; },
    get canRedo() { return redoStack.length > 0; },
    get undoLabel() { return undoStack.at(-1)?.label ?? null; },
    get undoDepth() { return undoStack.length; },
    get redoDepth() { return redoStack.length; }
  });
}

export function applyTimelineCommand(history, command) {
  if (!history || typeof history.commit !== 'function') throw new TypeError('A timeline history store is required.');
  return history.commit(command?.type || 'Edit timeline', draft => applyCommand(draft, command));
}
