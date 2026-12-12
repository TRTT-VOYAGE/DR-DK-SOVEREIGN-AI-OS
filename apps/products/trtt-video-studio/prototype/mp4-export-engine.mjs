/**
 * TRTT Video Studio — deterministic MP4 engine foundation.
 *
 * The caller supplies composed canvas frames and one timeline-aligned,
 * already-mixed AudioBuffer. Editor decoding/mixing remains a separate layer.
 * Mediabunny is loaded lazily from a pinned CDN build for this prototype.
 */
import { assertMp4Structure } from './mp4-inspector.mjs';

export const MP4_ENGINE_VERSION = 'mediabunny@1.66.5';
export const DEFAULT_MP4_CONFIG = Object.freeze({
  width: 1280, height: 720, frameRate: 30,
  videoBitrate: 5_000_000, audioBitrate: 192_000,
  maxDurationSeconds: 30
});

export function buildFrameSchedule(durationSeconds, frameRate = DEFAULT_MP4_CONFIG.frameRate) {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    throw new RangeError('Export duration must be a positive finite number.');
  }
  if (!Number.isInteger(frameRate) || frameRate < 1 || frameRate > 60) {
    throw new RangeError('Frame rate must be an integer from 1 to 60.');
  }
  const frameCount = Math.ceil(durationSeconds * frameRate);
  if (!Number.isSafeInteger(frameCount) || frameCount > 100_000) {
    throw new RangeError('The requested frame schedule exceeds the safe in-memory limit.');
  }
  return Array.from({ length: frameCount }, (_, index) => ({
    index,
    timestamp: index / frameRate,
    duration: Math.min(1 / frameRate, durationSeconds - index / frameRate)
  }));
}

/** Pure preflight validation, kept separate so malformed jobs fail before codecs or muxers allocate resources. */
export function validateMp4ExportInputs({
  durationSeconds, frameRate = DEFAULT_MP4_CONFIG.frameRate,
  width = DEFAULT_MP4_CONFIG.width, height = DEFAULT_MP4_CONFIG.height,
  audioBuffer, maxDurationSeconds = DEFAULT_MP4_CONFIG.maxDurationSeconds
} = {}) {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    throw new RangeError('Export duration must be a positive finite number.');
  }
  if (!Number.isFinite(maxDurationSeconds) || maxDurationSeconds <= 0 || durationSeconds > maxDurationSeconds) {
    throw new RangeError('Export duration exceeds the configured '+maxDurationSeconds+' second limit.');
  }
  if (!Number.isInteger(frameRate) || frameRate < 1 || frameRate > 60) {
    throw new RangeError('Frame rate must be an integer from 1 to 60.');
  }
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 16 || height < 16 || width > 3840 || height > 2160 || width * height > 8_294_400) {
    throw new RangeError('Canvas dimensions must be valid and no larger than 3840×2160.');
  }
  if (!audioBuffer || !Number.isFinite(audioBuffer.sampleRate) || audioBuffer.sampleRate < 8_000 ||
      !Number.isInteger(audioBuffer.numberOfChannels) || audioBuffer.numberOfChannels < 1 ||
      !Number.isFinite(audioBuffer.duration) || !Number.isInteger(audioBuffer.length) || audioBuffer.length < 1) {
    throw new TypeError('A decoded, timeline-mixed AudioBuffer is required for MP4 export.');
  }
  const durationTolerance = Math.max(1 / audioBuffer.sampleRate, 0.0001);
  if (Math.abs(audioBuffer.duration - durationSeconds) > durationTolerance) {
    throw new RangeError('The mixed audio duration must match the video duration within one audio sample.');
  }
  return { frameCount: buildFrameSchedule(durationSeconds, frameRate).length, durationTolerance };
}

/**
 * Seek a decoded HTMLVideoElement to a requested source timestamp.
 * Resolves only after the browser reports seek completion and a drawable frame.
 * This is the deterministic source-frame boundary used by the future editor adapter.
 */
function waitForMediaEvent(video, successEvent, { signal, timeoutMs }) {
  return new Promise((resolve, reject) => {
    let timer;
    const cleanup = () => {
      clearTimeout(timer);
      video.removeEventListener(successEvent, onSuccess);
      video.removeEventListener('error', onError);
      signal?.removeEventListener('abort', onAbort);
    };
    const onSuccess = () => { cleanup(); resolve(); };
    const onError = () => { cleanup(); reject(new Error('The browser failed while decoding the source video.')); };
    const onAbort = () => { cleanup(); reject(new DOMException('Video frame seek cancelled.', 'AbortError')); };
    if (signal?.aborted) return onAbort();
    video.addEventListener(successEvent, onSuccess, { once: true });
    video.addEventListener('error', onError, { once: true });
    signal?.addEventListener('abort', onAbort, { once: true });
    timer = setTimeout(() => {
      cleanup();
      reject(new Error('Timed out waiting for source video event: '+successEvent+'.'));
    }, timeoutMs);
  });
}

export async function seekVideoToTime(video, seconds, { signal, timeoutMs = 10_000 } = {}) {
  if (!video || typeof video.addEventListener !== 'function' ||
      typeof video.removeEventListener !== 'function' ||
      typeof video.currentTime !== 'number') {
    throw new TypeError('A browser HTMLVideoElement is required.');
  }
  if (!Number.isFinite(seconds) || seconds < 0) {
    throw new RangeError('Source seek time must be a non-negative finite number.');
  }
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0 || timeoutMs > 60_000) {
    throw new RangeError('Seek timeout must be between 1 and 60000 milliseconds.');
  }
  if (signal?.aborted) throw new DOMException('Video frame seek cancelled.', 'AbortError');
  if (video.readyState < 1) {
    await waitForMediaEvent(video, 'loadedmetadata', { signal, timeoutMs });
  }
  if (!Number.isFinite(video.duration) || seconds >= video.duration) {
    throw new RangeError('Requested source timestamp is outside the video duration.');
  }
  if (Math.abs(video.currentTime - seconds) > 0.000001) {
    const seeked = waitForMediaEvent(video, 'seeked', { signal, timeoutMs });
    video.currentTime = seconds;
    await seeked;
  }
  if (video.readyState < 2) {
    await waitForMediaEvent(video, 'loadeddata', { signal, timeoutMs });
  }
  if (signal?.aborted) throw new DOMException('Video frame seek cancelled.', 'AbortError');
  return { requestedTime: seconds, actualTime: video.currentTime, readyState: video.readyState };
}

export async function assertMp4EncoderSupport({
  width = DEFAULT_MP4_CONFIG.width, height = DEFAULT_MP4_CONFIG.height,
  frameRate = DEFAULT_MP4_CONFIG.frameRate, audioBuffer
} = {}) {
  if (typeof VideoEncoder === 'undefined' || typeof AudioEncoder === 'undefined') {
    throw new Error('This browser does not expose WebCodecs video and audio encoders.');
  }
  if (!audioBuffer || !Number.isFinite(audioBuffer.sampleRate) || !audioBuffer.numberOfChannels) {
    throw new Error('A decoded, timeline-mixed AudioBuffer is required for MP4 export.');
  }
  const videoConfig = {
    codec: 'avc1.42001f', width, height,
    bitrate: DEFAULT_MP4_CONFIG.videoBitrate, framerate: frameRate
  };
  const audioConfig = {
    codec: 'mp4a.40.2', sampleRate: audioBuffer.sampleRate,
    numberOfChannels: audioBuffer.numberOfChannels,
    bitrate: DEFAULT_MP4_CONFIG.audioBitrate
  };
  const [video, audio] = await Promise.all([
    VideoEncoder.isConfigSupported(videoConfig),
    AudioEncoder.isConfigSupported(audioConfig)
  ]);
  if (!video.supported) throw new Error('H.264/AVC encoding is unavailable for this export configuration.');
  if (!audio.supported) throw new Error('AAC encoding is unavailable for this export configuration.');
  return { videoConfig: video.config, audioConfig: audio.config };
}

function awaitAbortable(operation, signal) {
  if (!signal) return Promise.resolve().then(operation);
  if (signal.aborted) return Promise.reject(new DOMException('MP4 export cancelled.', 'AbortError'));
  let onAbort;
  const aborted = new Promise((_, reject) => {
    onAbort = () => reject(new DOMException('MP4 export cancelled.', 'AbortError'));
    signal.addEventListener('abort', onAbort, { once: true });
  });
  const work = Promise.resolve().then(operation);
  return Promise.race([work, aborted]).finally(() => {
    signal.removeEventListener('abort', onAbort);
  });
}

export async function renderCanvasToMp4({
  canvas, durationSeconds, audioBuffer, drawFrame,
  onProgress = () => {}, signal,
  frameRate = DEFAULT_MP4_CONFIG.frameRate,
  library, maxDurationSeconds = DEFAULT_MP4_CONFIG.maxDurationSeconds
}) {
  const isCanvas = typeof HTMLCanvasElement !== 'undefined' && canvas instanceof HTMLCanvasElement;
  const isOffscreenCanvas = typeof OffscreenCanvas !== 'undefined' && canvas instanceof OffscreenCanvas;
  if (!isCanvas && !isOffscreenCanvas) throw new TypeError('A canvas element is required for MP4 rendering.');
  if (typeof drawFrame !== 'function') throw new TypeError('drawFrame(timestamp, frameIndex) callback is required.');
  validateMp4ExportInputs({
    durationSeconds, frameRate, width: canvas.width, height: canvas.height,
    audioBuffer, maxDurationSeconds
  });
  if (signal?.aborted) throw new DOMException('MP4 export cancelled.', 'AbortError');
  const schedule = buildFrameSchedule(durationSeconds, frameRate);
  await assertMp4EncoderSupport({ width: canvas.width, height: canvas.height, frameRate, audioBuffer });
  if (signal?.aborted) throw new DOMException('MP4 export cancelled.', 'AbortError');

  const api = library || await import('https://cdn.jsdelivr.net/npm/mediabunny@1.66.5/+esm');
  if (signal?.aborted) throw new DOMException('MP4 export cancelled.', 'AbortError');
  const { Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource, Quality } = api;
  for (const [name, value] of Object.entries({ Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource, Quality })) {
    if (typeof value !== 'function') throw new Error('Mediabunny API is missing '+name+'.');
  }

  const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() });
  let videoSource;
  let audioSource;
  let finalized = false;
  let cancelRequested = false;
  let cancelPromise;
  const cancelOutput = () => {
    if (!cancelRequested && typeof output.cancel === 'function') {
      cancelRequested = true;
      cancelPromise = Promise.resolve().then(() => output.cancel()).catch(() => {});
    }
    return cancelPromise;
  };
  const onAbort = () => { void cancelOutput(); };
  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    videoSource = new CanvasSource(canvas, {
      codec: 'avc', quality: new Quality({ bitrate: DEFAULT_MP4_CONFIG.videoBitrate })
    });
    audioSource = new AudioBufferSource({
      codec: 'aac', quality: new Quality({ bitrate: DEFAULT_MP4_CONFIG.audioBitrate })
    });
    output.addVideoTrack(videoSource, { frameRate });
    output.addAudioTrack(audioSource);
    await awaitAbortable(() => output.start(), signal);
    for (const frame of schedule) {
      if (signal?.aborted) throw new DOMException('MP4 export cancelled.', 'AbortError');
      await drawFrame(frame.timestamp, frame.index);
      if (signal?.aborted) throw new DOMException('MP4 export cancelled.', 'AbortError');
      await awaitAbortable(() => videoSource.add(frame.timestamp, frame.duration), signal);
      onProgress({ completed: frame.index + 1, total: schedule.length, fraction: (frame.index + 1) / schedule.length });
    }
    if (signal?.aborted) throw new DOMException('MP4 export cancelled.', 'AbortError');
    await awaitAbortable(() => audioSource.add(audioBuffer), signal);
    videoSource.close();
    audioSource.close();
    await awaitAbortable(() => output.finalize(), signal);
    finalized = true;
    // Do not infer track codecs from the file extension or ftyp box.
    // Ask the muxer for its finalized, track-derived MIME declaration.
    const finalizedMimeType = await output.getMimeType();
    if (typeof finalizedMimeType !== 'string' ||
        !/^video\/mp4(?:;|$)/i.test(finalizedMimeType) ||
        !/avc1\./i.test(finalizedMimeType) ||
        !/mp4a\.40\.2/i.test(finalizedMimeType)) {
      throw new Error('Finalized MP4 is missing the expected H.264 video and AAC audio track declarations.');
    }
    const buffer = output.target.buffer;
    if (!(buffer instanceof ArrayBuffer) && !ArrayBuffer.isView(buffer)) {
      throw new Error('Mediabunny finalized without a readable MP4 buffer.');
    }
    const bytes = buffer instanceof ArrayBuffer
      ? new Uint8Array(buffer)
      : new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    if (bytes.byteLength < 16 || String.fromCharCode(...bytes.slice(4, 8)) !== 'ftyp') {
      throw new Error('The finalized output does not contain an MP4 ftyp signature.');
    }
    // Independently parse the ISO-BMFF structure; do not rely only on the muxer's MIME claim.
    assertMp4Structure(bytes, {
      expectedDurationSeconds: durationSeconds,
      expectedFrameCount: schedule.length,
      expectedWidth: canvas.width,
      expectedHeight: canvas.height
    });
    return new Blob([bytes], { type: finalizedMimeType });
  } catch (error) {
    if (!finalized) await cancelOutput();
    throw error;
  } finally {
    signal?.removeEventListener('abort', onAbort);
    try { videoSource?.close(); } catch { /* already closed or not constructed */ }
    try { audioSource?.close(); } catch { /* already closed or not constructed */ }
  }
}
