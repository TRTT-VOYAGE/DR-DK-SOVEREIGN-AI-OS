/**
 * TRTT Video Studio — deterministic MP4 engine foundation.
 *
 * This module deliberately does not own editor state or decode source media.
 * The caller supplies a fully composed canvas frame-by-frame and one
 * timeline-aligned, already-mixed AudioBuffer. That boundary keeps timeline
 * decisions separate from container/codec work.
 *
 * Mediabunny is loaded lazily from a pinned CDN build for this prototype.
 * Production packaging must vendor/bundle the dependency and review MPL-2.0.
 */

export const MP4_ENGINE_VERSION = 'mediabunny@1.66.5';
export const DEFAULT_MP4_CONFIG = Object.freeze({
  width: 1280,
  height: 720,
  frameRate: 30,
  videoBitrate: 5_000_000,
  audioBitrate: 192_000,
  maxDurationSeconds: 120
});

export function buildFrameSchedule(durationSeconds, frameRate = DEFAULT_MP4_CONFIG.frameRate) {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    throw new RangeError('Export duration must be a positive finite number.');
  }
  if (!Number.isInteger(frameRate) || frameRate < 1 || frameRate > 60) {
    throw new RangeError('Frame rate must be an integer from 1 to 60.');
  }
  const frameCount = Math.ceil(durationSeconds * frameRate);
  return Array.from({ length: frameCount }, (_, index) => ({
    index,
    timestamp: index / frameRate,
    duration: Math.min(1 / frameRate, durationSeconds - index / frameRate)
  }));
}

export async function assertMp4EncoderSupport({
  width = DEFAULT_MP4_CONFIG.width,
  height = DEFAULT_MP4_CONFIG.height,
  frameRate = DEFAULT_MP4_CONFIG.frameRate,
  audioBuffer
} = {}) {
  if (typeof VideoEncoder === 'undefined' || typeof AudioEncoder === 'undefined') {
    throw new Error('This browser does not expose WebCodecs video and audio encoders.');
  }
  if (!audioBuffer || !Number.isFinite(audioBuffer.sampleRate) || !audioBuffer.numberOfChannels) {
    throw new Error('A decoded, timeline-mixed AudioBuffer is required for MP4 export.');
  }
  const videoConfig = {
    codec: 'avc1.42001f',
    width,
    height,
    bitrate: DEFAULT_MP4_CONFIG.videoBitrate,
    framerate: frameRate
  };
  const audioConfig = {
    codec: 'mp4a.40.2',
    sampleRate: audioBuffer.sampleRate,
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

export async function renderCanvasToMp4({
  canvas,
  durationSeconds,
  audioBuffer,
  drawFrame,
  onProgress = () => {},
  signal,
  frameRate = DEFAULT_MP4_CONFIG.frameRate,
  library,
  maxDurationSeconds = DEFAULT_MP4_CONFIG.maxDurationSeconds
}) {
  if (!(canvas instanceof HTMLCanvasElement) && !(typeof OffscreenCanvas !== 'undefined' && canvas instanceof OffscreenCanvas)) {
    throw new TypeError('A canvas element is required for MP4 rendering.');
  }
  if (typeof drawFrame !== 'function') throw new TypeError('drawFrame(timestamp, frameIndex) callback is required.');
  if (durationSeconds > maxDurationSeconds) {
    throw new RangeError('This browser MP4 prototype is limited to '+maxDurationSeconds+' seconds per export.');
  }
  const schedule = buildFrameSchedule(durationSeconds, frameRate);
  await assertMp4EncoderSupport({ width: canvas.width, height: canvas.height, frameRate, audioBuffer });
  const api = library || await import('https://cdn.jsdelivr.net/npm/mediabunny@1.66.5/+esm');
  const {
    Output, Mp4OutputFormat, BufferTarget, CanvasSource,
    AudioBufferSource, Quality
  } = api;
  for (const [name, value] of Object.entries({ Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource, Quality })) {
    if (typeof value !== 'function') throw new Error('Mediabunny API is missing '+name+'.');
  }

  const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() });
  const videoSource = new CanvasSource(canvas, {
    codec: 'avc',
    quality: new Quality({ bitrate: DEFAULT_MP4_CONFIG.videoBitrate })
  });
  const audioSource = new AudioBufferSource({
    codec: 'aac',
    quality: new Quality({ bitrate: DEFAULT_MP4_CONFIG.audioBitrate })
  });
  output.addVideoTrack(videoSource, { frameRate });
  output.addAudioTrack(audioSource);
  let finalized = false;
  try {
    await output.start();
    for (const frame of schedule) {
      if (signal?.aborted) throw new DOMException('MP4 export cancelled.', 'AbortError');
      await drawFrame(frame.timestamp, frame.index);
      await videoSource.add(frame.timestamp, frame.duration);
      onProgress({ completed: frame.index + 1, total: schedule.length, fraction: (frame.index + 1) / schedule.length });
    }
    await audioSource.add(audioBuffer);
    videoSource.close();
    audioSource.close();
    await output.finalize();
    finalized = true;
    const buffer = output.target.buffer;
    if (!(buffer instanceof ArrayBuffer) && !ArrayBuffer.isView(buffer)) {
      throw new Error('Mediabunny finalized without a readable MP4 buffer.');
    }
    const bytes = buffer instanceof ArrayBuffer ? new Uint8Array(buffer) : new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    if (bytes.byteLength < 16 || String.fromCharCode(...bytes.slice(4, 8)) !== 'ftyp') {
      throw new Error('The finalized output does not contain an MP4 ftyp signature.');
    }
    return new Blob([bytes], { type: 'video/mp4' });
  } catch (error) {
    if (!finalized) {
      try { await output.cancel(); } catch { /* preserve the original failure */ }
    }
    throw error;
  }
}
