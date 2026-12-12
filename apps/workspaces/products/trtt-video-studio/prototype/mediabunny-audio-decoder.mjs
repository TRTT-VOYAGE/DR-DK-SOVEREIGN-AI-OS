/**
 * Local media audio decoder backed by Mediabunny.
 *
 * Files are read directly from the browser File/Blob object. No upload or
 * remote media URL is used. Audio is decoded track-by-track and rendered into
 * one timeline-friendly AudioBuffer at the editor AudioContext sample rate.
 */
export const MEDIABUNNY_AUDIO_DECODER_VERSION = '1.0.0';
export const DEFAULT_AUDIO_DECODE_LIMITS = Object.freeze({
  maxFileBytes: 1024 * 1024 * 1024,
  maxDecodedBytes: 128 * 1024 * 1024,
  outputChannels: 2
});

async function loadMediabunny(library) {
  const api = library || await import('https://cdn.jsdelivr.net/npm/mediabunny@1.66.5/+esm');
  for (const name of ['Input', 'ALL_FORMATS', 'BlobSource', 'AudioBufferSink']) {
    if (api[name] == null) throw new Error('Mediabunny API is missing ' + name + '.');
  }
  if (typeof api.Input !== 'function' || typeof api.BlobSource !== 'function' || typeof api.AudioBufferSink !== 'function') {
    throw new TypeError('Mediabunny input and audio sink exports are not constructors.');
  }
  return api;
}

function abortError() {
  return new DOMException('Media audio decoding was cancelled.', 'AbortError');
}

/**
 * Decode the primary audio track from a local File/Blob.
 * Returns a silent buffer for video files without an audio track; callers must
 * reject that result for an imported audio-only timeline clip.
 */
export async function decodeLocalAssetAudio({
  file, audioContext, library, signal,
  mediaDurationSeconds,
  mediaStartTimestamp = 0,
  maxFileBytes = DEFAULT_AUDIO_DECODE_LIMITS.maxFileBytes,
  maxDecodedBytes = DEFAULT_AUDIO_DECODE_LIMITS.maxDecodedBytes,
  outputChannels = DEFAULT_AUDIO_DECODE_LIMITS.outputChannels,
  onProgress = () => {}
} = {}) {
  if (!file || typeof file.slice !== 'function' || !Number.isFinite(file.size)) {
    throw new TypeError('A local File or Blob is required.');
  }
  if (!audioContext || typeof audioContext.createBuffer !== 'function' || !Number.isFinite(audioContext.sampleRate)) {
    throw new TypeError('A Web Audio context is required.');
  }
  if (!Number.isSafeInteger(maxFileBytes) || maxFileBytes < 1 || file.size > maxFileBytes) {
    throw new RangeError('Source file exceeds the configured local decode size limit.');
  }
  if (!Number.isSafeInteger(maxDecodedBytes) || maxDecodedBytes < 1024) {
    throw new RangeError('Decoded audio memory limit must be at least 1 KiB.');
  }
  if (!Number.isInteger(outputChannels) || outputChannels < 1 || outputChannels > 2) {
    throw new RangeError('Audio output must use one or two channels.');
  }
  if (signal?.aborted) throw abortError();

  const api = await loadMediabunny(library);
  if (signal?.aborted) throw abortError();
  const input = new api.Input({ formats: api.ALL_FORMATS, source: new api.BlobSource(file) });
  let abortHandler;
  try {
    abortHandler = () => input.dispose();
    signal?.addEventListener('abort', abortHandler, { once: true });
    if (signal?.aborted) throw abortError();
    if (!(await input.canRead())) throw new Error('Mediabunny cannot read this local media format.');
    const track = await input.getPrimaryAudioTrack();
    if (!track) {
      const silentDuration = Number(mediaDurationSeconds);
      if (!Number.isFinite(silentDuration) || silentDuration <= 0) throw new Error('Media duration is required when the source has no audio track.');
      const silentFrames = Math.ceil(silentDuration * audioContext.sampleRate);
      if (silentFrames > 0 && silentFrames * outputChannels * 4 > maxDecodedBytes) {
        throw new RangeError('Silent audio timeline exceeds the configured decoded memory limit.');
      }
      return {
        hasAudio: false,
        audioBuffer: audioContext.createBuffer(outputChannels, Math.max(1, silentFrames), audioContext.sampleRate),
        sourceDuration: silentDuration,
        trackCodec: null
      };
    }

    const duration = await track.computeDuration();
    const firstTimestamp = await track.getFirstTimestamp();
    if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(firstTimestamp)) {
      throw new Error('The primary audio track has invalid timing metadata.');
    }
    const audioEnd = Math.max(0, duration);
    // Standalone audio clips start at their first decoded presentation sample.
    // Video audio instead receives the video track origin from the editor so
    // any audio lead/lag remains correctly positioned on the video timeline.
    const mediaStart = mediaStartTimestamp === null ? firstTimestamp : Number(mediaStartTimestamp);
    const timelineDuration = Number.isFinite(mediaDurationSeconds) && mediaDurationSeconds > 0
      ? mediaDurationSeconds : audioEnd - mediaStart;
    if (!Number.isFinite(timelineDuration) || timelineDuration <= 0 || !Number.isFinite(mediaStart) || mediaStart < 0) {
      throw new Error('Media timeline duration or start timestamp is invalid.');
    }
    const mediaEnd = Math.min(mediaStart + timelineDuration, audioEnd);
    const decodeStart = Math.max(mediaStart, firstTimestamp);
    if (mediaEnd <= decodeStart || decodeStart >= audioEnd) {
      throw new Error('The primary audio track has no samples inside the media timeline.');
    }
    const frameCount = Math.max(1, Math.ceil(timelineDuration * audioContext.sampleRate));
    const decodedBytes = frameCount * outputChannels * Float32Array.BYTES_PER_ELEMENT;
    if (!Number.isSafeInteger(frameCount) || decodedBytes > maxDecodedBytes) {
      throw new RangeError('Decoded audio exceeds the configured memory budget.');
    }
    const OfflineContext = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
    if (typeof OfflineContext !== 'function') {
      throw new Error('OfflineAudioContext is unavailable; safe timeline audio mixing cannot run.');
    }
    const offline = new OfflineContext(outputChannels, frameCount, audioContext.sampleRate);
    const sink = new api.AudioBufferSink(track);
    let chunks = 0;
    let decodedInputBytes = 0;
    for await (const wrapped of sink.buffers(decodeStart, mediaEnd)) {
      if (signal?.aborted) throw abortError();
      const buffer = wrapped?.buffer;
      const timestamp = Number(wrapped?.timestamp);
      if (!buffer || !Number.isFinite(timestamp) || !Number.isSafeInteger(buffer.length) || buffer.length < 1 ||
          !Number.isInteger(buffer.numberOfChannels) || buffer.numberOfChannels < 1 || buffer.numberOfChannels > 32 ||
          !Number.isFinite(buffer.sampleRate) || buffer.sampleRate <= 0 ||
          !Number.isFinite(buffer.duration) || buffer.duration <= 0) {
        throw new Error('Mediabunny returned an invalid decoded audio chunk.');
      }
      const chunkBytes = buffer.length * buffer.numberOfChannels * Float32Array.BYTES_PER_ELEMENT;
      if (!Number.isSafeInteger(chunkBytes) || chunkBytes < 1) {
        throw new RangeError('Decoded audio chunk size is outside the safe memory range.');
      }
      decodedInputBytes += chunkBytes;
      // The offline destination buffer and decoded source chunks coexist until
      // rendering completes, so budget their combined peak rather than each
      // allocation independently.
      if (!Number.isSafeInteger(decodedInputBytes) || decodedInputBytes + decodedBytes > maxDecodedBytes) {
        throw new RangeError('Combined decoded audio buffers exceed the configured memory budget.');
      }
      const destinationTime = Math.max(0, timestamp - mediaStart);
      const sourceOffset = Math.max(0, decodeStart - timestamp);
      const availableDuration = Math.min(buffer.duration - sourceOffset, timelineDuration - destinationTime);
      if (availableDuration <= 0 || destinationTime >= timelineDuration) continue;
      const source = offline.createBufferSource();
      source.buffer = buffer;
      source.connect(offline.destination);
      source.start(destinationTime, sourceOffset, availableDuration);
      chunks += 1;
      onProgress({ chunks, fraction: Math.min(1, (destinationTime + availableDuration) / timelineDuration) });
    }
    if (signal?.aborted) throw abortError();
    if (chunks === 0) throw new Error('The primary audio track contains no decodable audio samples.');
    const audioBuffer = await offline.startRendering();
    if (signal?.aborted) throw abortError();
    return {
      hasAudio: true,
      audioBuffer,
      sourceDuration: timelineDuration,
      trackCodec: await track.getCodecParameterString(),
      decodedChunks: chunks,
      decodedInputBytes
    };
  } finally {
    signal?.removeEventListener('abort', abortHandler);
    input.dispose();
  }
}
