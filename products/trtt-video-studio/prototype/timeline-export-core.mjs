/**
 * TRTT Video Studio — deterministic timeline planning and offline media core.
 *
 * This module is deliberately DOM-independent. The browser adapter is responsible
 * for decoding source assets and seeking HTMLVideoElements to the source times
 * returned by resolveTimelineFrame(). Audio decoding is supplied as AudioBuffers.
 */
export const TIMELINE_EXPORT_CORE_VERSION = '1.0.0';

export const VIDEO_EFFECT_TYPES = Object.freeze(['mono', 'warm', 'cool', 'vivid', 'soft']);
const VIDEO_EFFECT_FILTERS = Object.freeze({
  mono: 'grayscale(1)',
  warm: 'sepia(.35) saturate(1.25)',
  cool: 'saturate(.85) hue-rotate(12deg)',
  vivid: 'saturate(1.35) contrast(1.08)',
  soft: 'contrast(.92) brightness(1.04)'
});

export function normalizeVideoEffects(value = []) {
  const effects = Array.isArray(value) ? value : (value && value !== 'none' ? [value] : []);
  if (effects.length > 8) throw new RangeError('A clip may contain at most 8 stacked video effects.');
  const normalized = [];
  for (const effect of effects) {
    if (!VIDEO_EFFECT_TYPES.includes(effect)) throw new RangeError('Unsupported video effect: ' + effect);
    if (normalized.includes(effect)) throw new RangeError('Video effect stacks cannot contain duplicates.');
    normalized.push(effect);
  }
  return normalized;
}

export function getVideoEffectFilter(value = []) {
  return normalizeVideoEffects(value).map(effect => VIDEO_EFFECT_FILTERS[effect]).join(' ') || 'none';
}

const finite = (value, label, { min = -Infinity, max = Infinity } = {}) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max) {
    throw new RangeError(label + ' must be a finite number in [' + min + ', ' + max + '].');
  }
  return number;
};

const assetDuration = (durations, assetId, label) => {
  const value = durations instanceof Map ? durations.get(assetId) : durations?.[assetId];
  return finite(value, label + ' source duration', { min: Number.EPSILON });
};

const sourceRange = (clip, durations, label) => {
  const duration = assetDuration(durations, clip.assetId, label);
  const start = finite(clip.inPoint ?? 0, label + ' source in', { min: 0 });
  const end = clip.outPoint == null ? duration : finite(clip.outPoint, label + ' source out', { min: 0, max: duration });
  if (start >= duration || end <= start) throw new RangeError(label + ' has an invalid source trim range.');
  return { sourceIn: start, sourceOut: end, duration: end - start };
};

export function normalizeOverlayKeyframes(clip) {
  const fallback = [
    { at: 0, x: clip.x ?? 72, y: clip.y ?? 8, width: clip.width ?? 24, opacity: clip.opacity ?? 1, easing: 'linear' },
    { at: 1, x: clip.endX ?? clip.x ?? 72, y: clip.endY ?? clip.y ?? 8, width: clip.endWidth ?? clip.width ?? 24, opacity: clip.endOpacity ?? clip.opacity ?? 1, easing: 'linear' }
  ];
  const source = Array.isArray(clip.keyframes) && clip.keyframes.length ? clip.keyframes : fallback;
  if (source.length > 100) throw new RangeError('An overlay may contain at most 100 keyframes.');
  const frames = source.map((frame, index) => ({
    at: finite(frame.at, 'Keyframe ' + (index + 1) + ' position', { min: 0, max: 1 }),
    x: finite(frame.x ?? 72, 'Keyframe x', { min: 0, max: 100 }),
    y: finite(frame.y ?? 8, 'Keyframe y', { min: 0, max: 100 }),
    width: finite(frame.width ?? 24, 'Keyframe width', { min: 5, max: 100 }),
    opacity: finite(frame.opacity ?? 1, 'Keyframe opacity', { min: 0, max: 1 }),
    easing: ['linear', 'ease-in', 'ease-out', 'ease-in-out'].includes(frame.easing) ? frame.easing : 'linear'
  })).sort((a, b) => a.at - b.at);
  for (let index = 1; index < frames.length; index += 1) {
    if (frames[index].at <= frames[index - 1].at) throw new RangeError('Overlay keyframe positions must be unique.');
  }
  return frames;
}

export function interpolateOverlayTransform(keyframes, progress) {
  if (!Array.isArray(keyframes) || keyframes.length === 0) throw new TypeError('At least one overlay keyframe is required.');
  const t = Math.max(0, Math.min(1, finite(progress, 'Overlay progress')));
  if (t <= keyframes[0].at) return { ...keyframes[0] };
  for (let index = 1; index < keyframes.length; index += 1) {
    const next = keyframes[index];
    if (t <= next.at) {
      const previous = keyframes[index - 1];
      const span = next.at - previous.at;
      const raw = span > 0 ? Math.max(0, Math.min(1, (t - previous.at) / span)) : 1;
      const eased = previous.easing === 'ease-in' ? raw * raw
        : previous.easing === 'ease-out' ? 1 - (1 - raw) * (1 - raw)
        : previous.easing === 'ease-in-out' ? (raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2)
        : raw;
      return {
        x: previous.x + (next.x - previous.x) * eased,
        y: previous.y + (next.y - previous.y) * eased,
        width: previous.width + (next.width - previous.width) * eased,
        opacity: previous.opacity + (next.opacity - previous.opacity) * eased
      };
    }
  }
  return { ...keyframes[keyframes.length - 1] };
}

/**
 * Build a validated, immutable-by-convention export plan from editor state.
 * assetDurations maps each local asset id to its decoded media duration in seconds.
 */
export function buildTimelineExportPlan({
  videoClips = [], overlayClips = [], audioClips = [], captionCues = [],
  assetDurations, frameRate = 30, maxDurationSeconds = 600
} = {}) {
  if (!Array.isArray(videoClips) || videoClips.length === 0) throw new TypeError('At least one Video A clip is required.');
  if (!Array.isArray(overlayClips) || !Array.isArray(audioClips) || !Array.isArray(captionCues)) {
    throw new TypeError('Timeline lanes must be arrays.');
  }
  const fps = finite(frameRate, 'Frame rate', { min: 1, max: 60 });
  if (!Number.isInteger(fps)) throw new RangeError('Frame rate must be an integer.');
  const maxDuration = finite(maxDurationSeconds, 'Maximum export duration', { min: 0.1 });
  let cursor = 0;
  const baseSegments = videoClips.map((clip, index) => {
    if (!clip?.assetId) throw new TypeError('Video A clip ' + (index + 1) + ' has no source asset.');
    const range = sourceRange(clip, assetDurations, 'Video A clip ' + (index + 1));
    const segment = {
      id: clip.id ?? 'video-a-' + index,
      assetId: clip.assetId,
      timelineStart: cursor,
      timelineEnd: cursor + range.duration,
      sourceIn: range.sourceIn,
      sourceOut: range.sourceOut,
      duration: range.duration,
      effect: ['none', ...VIDEO_EFFECT_TYPES].includes(clip.effect) ? clip.effect : 'none',
      effects: normalizeVideoEffects(clip.effects ?? clip.effect),
      fadeIn: finite(clip.fadeIn ?? 0, 'Video A fade-in', { min: 0, max: range.duration }),
      fadeOut: finite(clip.fadeOut ?? 0, 'Video A fade-out', { min: 0, max: range.duration }),
      sourceGain: finite(clip.sourceGain ?? 1, 'Video A source gain', { min: 0, max: 2 })
    };
    cursor = segment.timelineEnd;
    return segment;
  });
  const duration = cursor;
  if (duration > maxDuration) throw new RangeError('Timeline duration exceeds the configured export limit.');
  const overlays = overlayClips.map((clip, index) => {
    if (!clip?.assetId) throw new TypeError('Video B clip ' + (index + 1) + ' has no source asset.');
    const range = sourceRange(clip, assetDurations, 'Video B clip ' + (index + 1));
    const timelineStart = finite(clip.timelineStart ?? 0, 'Video B timeline start', { min: 0 });
    const timelineEnd = timelineStart + range.duration;
    if (timelineEnd > duration + 1e-7) throw new RangeError('Video B clip ' + (index + 1) + ' extends beyond the Video A sequence.');
    return {
      id: clip.id ?? 'video-b-' + index,
      assetId: clip.assetId,
      timelineStart,
      timelineEnd,
      sourceIn: range.sourceIn,
      sourceOut: range.sourceOut,
      duration: range.duration,
      keyframes: normalizeOverlayKeyframes(clip)
    };
  });
  // Frame iterators are keyed by timeline segment id. Reject duplicate
  // Video A/Video B ids before the browser adapter can alias two sources.
  const videoSegmentIds = new Set();
  for (const segment of [...baseSegments, ...overlays]) {
    if (videoSegmentIds.has(segment.id)) {
      throw new RangeError('Video timeline segment ids must be unique; duplicate id: ' + segment.id + '.');
    }
    videoSegmentIds.add(segment.id);
  }

  const audioSegments = [];
  for (let index = 0; index < baseSegments.length; index += 1) {
    const segment = baseSegments[index];
    audioSegments.push({
      id: segment.id + ':source-audio',
      kind: 'video-source',
      assetId: segment.assetId,
      timelineStart: segment.timelineStart,
      timelineEnd: segment.timelineEnd,
      sourceIn: segment.sourceIn,
      duration: segment.duration,
      gain: segment.sourceGain
    });
  }
  audioClips.forEach((clip, index) => {
    if (!clip?.assetId) throw new TypeError('Audio clip ' + (index + 1) + ' has no source asset.');
    const range = sourceRange(clip, assetDurations, 'Audio clip ' + (index + 1));
    const timelineStart = finite(clip.timelineStart ?? 0, 'Audio timeline start', { min: 0 });
    const timelineEnd = timelineStart + range.duration;
    if (timelineEnd > duration + 1e-7) throw new RangeError('Audio clip ' + (index + 1) + ' extends beyond the Video A sequence.');
    audioSegments.push({
      id: clip.id ?? 'audio-' + index,
      kind: 'audio-clip',
      assetId: clip.assetId,
      timelineStart,
      timelineEnd,
      sourceIn: range.sourceIn,
      duration: range.duration,
      gain: finite(clip.gain ?? 1, 'Audio clip gain', { min: 0, max: 2 }),
      fadeIn: finite(clip.fadeIn ?? 0, 'Audio fade-in', { min: 0, max: range.duration }),
      fadeOut: finite(clip.fadeOut ?? 0, 'Audio fade-out', { min: 0, max: range.duration })
    });
    const segment = audioSegments[audioSegments.length - 1];
    if (segment.fadeIn + segment.fadeOut > segment.duration + 1e-9) {
      throw new RangeError('Audio fade-in and fade-out cannot overlap beyond the clip duration.');
    }
  });
  const cues = captionCues.map((cue, index) => {
    const startMs = finite(cue.startMs, 'Caption ' + (index + 1) + ' start', { min: 0 });
    const endMs = finite(cue.endMs, 'Caption ' + (index + 1) + ' end', { min: 0 });
    const text = String(cue.text ?? '').trim();
    if (endMs <= startMs || endMs > duration * 1000 + 1) throw new RangeError('Caption ' + (index + 1) + ' has invalid timing.');
    if (!text) throw new TypeError('Caption ' + (index + 1) + ' text cannot be empty.');
    return { startMs, endMs, text };
  }).sort((a, b) => a.startMs - b.startMs);
  const frameCount = Math.ceil(duration * fps);
  if (!Number.isSafeInteger(frameCount) || frameCount > 100_000) throw new RangeError('Export frame count exceeds the safe limit.');
  return {
    duration,
    frameRate: fps,
    frameCount,
    width: 1280,
    height: 720,
    baseSegments,
    overlays,
    audioSegments,
    cues
  };
}

/** Resolve one output timestamp into source timestamps for the decoder adapter. */
export function resolveTimelineFrame(plan, timestampSeconds) {
  const timestamp = finite(timestampSeconds, 'Output timestamp', { min: 0 });
  if (timestamp >= plan.duration) throw new RangeError('Output timestamp is outside the timeline.');
  const base = plan.baseSegments.find(segment => timestamp >= segment.timelineStart && timestamp < segment.timelineEnd);
  if (!base) throw new Error('No Video A source covers the requested output timestamp.');
  const activeOverlays = plan.overlays
    .filter(segment => timestamp >= segment.timelineStart && timestamp < segment.timelineEnd)
    .map(segment => ({
      ...segment,
      sourceTime: segment.sourceIn + timestamp - segment.timelineStart,
      progress: (timestamp - segment.timelineStart) / segment.duration,
      transform: interpolateOverlayTransform(segment.keyframes, (timestamp - segment.timelineStart) / segment.duration)
    }));
  const timeMs = timestamp * 1000;
  return {
    timestamp,
    base: { ...base, sourceTime: base.sourceIn + timestamp - base.timelineStart, localTime: timestamp - base.timelineStart },
    overlays: activeOverlays,
    captions: plan.cues.filter(cue => timeMs >= cue.startMs && timeMs < cue.endMs)
  };
}

function getDecodedBuffer(decodedAudio, assetId) {
  const buffer = decodedAudio instanceof Map ? decodedAudio.get(assetId) : decodedAudio?.[assetId];
  if (!buffer || typeof buffer.getChannelData !== 'function') {
    throw new TypeError('Decoded audio is missing for source asset ' + assetId + '.');
  }
  return buffer;
}

/**
 * Mix every Video A source-audio segment and imported audio clip into one
 * timeline-aligned AudioBuffer. All source buffers must share the destination
 * sample rate; decode them through the same AudioContext before calling.
 */
export function mixTimelineAudio({ plan, decodedAudio, audioContext, outputChannels = 2, limiterCeiling = 0.98 } = {}) {
  if (!plan || !Array.isArray(plan.audioSegments)) throw new TypeError('A validated timeline export plan is required.');
  if (!audioContext || typeof audioContext.createBuffer !== 'function' || !Number.isFinite(audioContext.sampleRate)) {
    throw new TypeError('A live AudioContext is required to allocate the mixed AudioBuffer.');
  }
  const channels = finite(outputChannels, 'Output channel count', { min: 1, max: 2 });
  if (!Number.isInteger(channels)) throw new RangeError('Output channel count must be an integer.');
  const ceiling = finite(limiterCeiling, 'Limiter ceiling', { min: 0.1, max: 1 });
  const sampleRate = audioContext.sampleRate;
  const frameCount = Math.ceil(plan.duration * sampleRate);
  const output = audioContext.createBuffer(channels, frameCount, sampleRate);
  const destination = Array.from({ length: channels }, (_, index) => output.getChannelData(index));
  let segmentsMixed = 0;
  for (const segment of plan.audioSegments) {
    const source = getDecodedBuffer(decodedAudio, segment.assetId);
    if (source.sampleRate !== sampleRate) throw new RangeError('All decoded audio sources must use the AudioContext sample rate.');
    const sourceStart = Math.round(segment.sourceIn * sampleRate);
    const destinationStart = Math.round(segment.timelineStart * sampleRate);
    const frames = Math.min(
      Math.round(segment.duration * sampleRate),
      source.length - sourceStart,
      frameCount - destinationStart
    );
    if (sourceStart < 0 || destinationStart < 0 || frames <= 0) throw new RangeError('An audio segment has no decodable samples in its trim range.');
    const sourceChannels = source.numberOfChannels;
    const sourceData = Array.from({ length: sourceChannels }, (_, index) => source.getChannelData(index));
    for (let frame = 0; frame < frames; frame += 1) {
      for (let channel = 0; channel < channels; channel += 1) {
        let sample;
        if (channels === 1 && sourceChannels > 1) {
          sample = 0;
          for (let sourceChannel = 0; sourceChannel < sourceChannels; sourceChannel += 1) sample += sourceData[sourceChannel][sourceStart + frame] / sourceChannels;
        } else {
          const sourceChannel = sourceChannels === 1 ? 0 : Math.min(channel, sourceChannels - 1);
          sample = sourceData[sourceChannel][sourceStart + frame];
        }
        const elapsed = frame / sampleRate;
        const fadeInGain = segment.fadeIn > 0 ? Math.min(1, elapsed / segment.fadeIn) : 1;
        const remaining = segment.duration - elapsed;
        const fadeOutGain = segment.fadeOut > 0 ? Math.min(1, remaining / segment.fadeOut) : 1;
        destination[channel][destinationStart + frame] += sample * segment.gain * fadeInGain * fadeOutGain;
      }
    }
    segmentsMixed += 1;
  }
  let peakBeforeLimiter = 0;
  for (const channel of destination) {
    for (let index = 0; index < channel.length; index += 1) peakBeforeLimiter = Math.max(peakBeforeLimiter, Math.abs(channel[index]));
  }
  const limiterGain = peakBeforeLimiter > ceiling ? ceiling / peakBeforeLimiter : 1;
  if (limiterGain < 1) {
    for (const channel of destination) for (let index = 0; index < channel.length; index += 1) channel[index] *= limiterGain;
  }
  return { audioBuffer: output, peakBeforeLimiter, limiterGain, segmentsMixed };
}

/** Parse strict HH:MM:SS[.,mmm] caption timestamps into safe integer milliseconds. */
export function parseCaptionTimestamp(value) {
  const match = /^(\\d{2,}):([0-5]\\d):([0-5]\\d)(?:[.,](\\d{1,3}))?$/.exec(String(value ?? '').trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const milliseconds = Number((match[4] ?? '').padEnd(3, '0') || 0);
  const total = ((hours * 60 + minutes) * 60 + seconds) * 1000 + milliseconds;
  return Number.isSafeInteger(total) ? total : null;
}

export function formatSrtTimestamp(value) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError('SRT timestamps must be non-negative safe integer milliseconds.');
  }
  const hours = Math.floor(value / 3_600_000);
  const minutes = Math.floor(value % 3_600_000 / 60_000);
  const seconds = Math.floor(value % 60_000 / 1_000);
  const milliseconds = value % 1_000;
  return [hours, minutes, seconds].map(part => String(part).padStart(2, '0')).join(':') +
    ',' + String(milliseconds).padStart(3, '0');
}

export function serializeSrt(cues) {
  if (!Array.isArray(cues) || cues.length === 0) {
    throw new TypeError('At least one caption cue is required for SRT export.');
  }
  const lines = [];
  cues.forEach((cue, index) => {
    const start = parseCaptionTimestamp(cue?.start);
    const end = parseCaptionTimestamp(cue?.end);
    const text = typeof cue?.text === 'string' ? cue.text.trim().replace(/\\r\\n?/g, '\\n') : '';
    if (start === null || end === null || end <= start || !text) {
      throw new RangeError('Caption ' + (index + 1) + ' has invalid timing or empty text.');
    }
    lines.push(String(index + 1), formatSrtTimestamp(start) + ' --> ' + formatSrtTimestamp(end), text, '');
  });
  return '\\uFEFF' + lines.join('\\r\\n');
}

/** Unicode-aware caption wrapping; never splits a Bengali grapheme cluster. */
function fallbackGraphemeSegments(value) {
  const clusters = [];
  let current = '';
  let previousCodePoint = null;
  let joinNext = false;
  for (const unit of Array.from(value)) {
    const codePoint = unit.codePointAt(0);
    const isMark = /\p{M}/u.test(unit);
    const isJoiner = codePoint === 0x200D || codePoint === 0x200C;
    const isBengaliViramaFollower = previousCodePoint === 0x09CD;
    if (!current) current = unit;
    else if (isMark || isJoiner || joinNext || isBengaliViramaFollower) current += unit;
    else {
      clusters.push(current);
      current = unit;
    }
    joinNext = isJoiner;
    previousCodePoint = codePoint;
  }
  if (current) clusters.push(current);
  return clusters;
}

export function wrapCaptionText(context, value, maxWidth, locale = 'bn') {
  const text = String(value ?? '').trim();
  const width = finite(maxWidth, 'Caption maximum width', { min: 1 });
  if (!text) return [];
  const words = text.split(/\s+/u);
  const lines = [];
  let line = '';
  const graphemes = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(locale, { granularity: 'grapheme' })
    : null;
  const splitLongWord = word => {
    const units = graphemes ? Array.from(graphemes.segment(word), part => part.segment) : fallbackGraphemeSegments(word);
    const chunks = [];
    let chunk = '';
    for (const unit of units) {
      const candidate = chunk + unit;
      if (chunk && context.measureText(candidate).width > width) {
        chunks.push(chunk);
        chunk = unit;
      } else chunk = candidate;
    }
    if (chunk) chunks.push(chunk);
    return chunks;
  };
  for (const word of words) {
    const candidate = line ? line + ' ' + word : word;
    if (context.measureText(candidate).width <= width) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    const chunks = splitLongWord(word);
    line = chunks.pop() ?? '';
    lines.push(...chunks);
  }
  if (line) lines.push(line);
  return lines;
}

/** Draw one already-decoded frame using the resolved timeline state. */
export function drawTimelineFrame({
  context, width, height, frame, baseMedia, overlayMedia = new Map(),
  font = '600 40px sans-serif', locale = 'bn'
} = {}) {
  if (!context || typeof context.drawImage !== 'function') throw new TypeError('A 2D canvas context is required.');
  if (!frame?.base || !baseMedia) throw new TypeError('A resolved timeline frame and base video element are required.');
  const canvasWidth = finite(width, 'Canvas width', { min: 16 });
  const canvasHeight = finite(height, 'Canvas height', { min: 16 });
  context.save();
  try {
    context.fillStyle = '#080b19';
    context.fillRect(0, 0, canvasWidth, canvasHeight);
    const mediaWidth = baseMedia.displayWidth ?? baseMedia.videoWidth;
    const mediaHeight = baseMedia.displayHeight ?? baseMedia.videoHeight;
    if (mediaWidth > 0 && mediaHeight > 0) {
      const fadeIn = frame.base.fadeIn > 0 ? Math.min(1, frame.base.localTime / frame.base.fadeIn) : 1;
      const remaining = frame.base.duration - frame.base.localTime;
      const fadeOut = frame.base.fadeOut > 0 ? Math.min(1, Math.max(0, remaining / frame.base.fadeOut)) : 1;
      context.filter = getVideoEffectFilter(frame.base.effects ?? frame.base.effect);
      context.globalAlpha = Math.min(fadeIn, fadeOut);
      if (typeof baseMedia.drawWithFit === 'function') {
        baseMedia.drawWithFit(context, { fit: 'contain' });
      } else {
        const scale = Math.min(canvasWidth / mediaWidth, canvasHeight / mediaHeight);
        const drawWidth = mediaWidth * scale;
        const drawHeight = mediaHeight * scale;
        context.drawImage(baseMedia, (canvasWidth - drawWidth) / 2, (canvasHeight - drawHeight) / 2, drawWidth, drawHeight);
      }
      context.globalAlpha = 1;
      context.filter = 'none';
    }
    for (const overlay of frame.overlays) {
      const media = overlayMedia instanceof Map ? overlayMedia.get(overlay.id) : overlayMedia[overlay.id];
      const mediaWidth = media?.displayWidth ?? media?.videoWidth;
      const mediaHeight = media?.displayHeight ?? media?.videoHeight;
      if (!media || mediaWidth <= 0 || mediaHeight <= 0) continue;
      const transform = overlay.transform;
      const x = canvasWidth * transform.x / 100;
      const y = canvasHeight * transform.y / 100;
      const overlayWidth = canvasWidth * transform.width / 100;
      const overlayHeight = overlayWidth * mediaHeight / mediaWidth;
      context.globalAlpha = transform.opacity;
      context.fillStyle = '#FFFFFF';
      context.fillRect(x - 5, y - 5, overlayWidth + 10, overlayHeight + 10);
      if (typeof media.draw === 'function') media.draw(context, x, y, overlayWidth, overlayHeight);
      else context.drawImage(media, x, y, overlayWidth, overlayHeight);
      context.globalAlpha = 1;
    }
    for (const cue of frame.captions) {
      context.font = font;
      const lines = wrapCaptionText(context, cue.text, canvasWidth - 128, locale);
      if (!lines.length) continue;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      const lineHeight = 48;
      const padding = 18;
      const boxHeight = lines.length * lineHeight + padding * 2;
      const centerY = canvasHeight - 92;
      context.fillStyle = 'rgba(0,0,0,.72)';
      context.fillRect(48, centerY - boxHeight / 2, canvasWidth - 96, boxHeight);
      context.fillStyle = '#FFFFFF';
      lines.forEach((line, index) => context.fillText(line, canvasWidth / 2, centerY - boxHeight / 2 + padding + lineHeight * (index + 0.5), canvasWidth - 128));
    }
  } finally {
    context.restore();
  }
}
