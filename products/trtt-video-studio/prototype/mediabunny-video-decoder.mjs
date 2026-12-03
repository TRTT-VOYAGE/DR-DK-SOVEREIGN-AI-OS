/**
 * Frame-accurate local video input adapter for TRTT Video Studio.
 *
 * VideoSampleSink.samplesAtTimestamps() receives monotonically increasing
 * presentation timestamps. The caller owns and must close each yielded sample.
 */
export const MEDIABUNNY_VIDEO_DECODER_VERSION = '1.0.0';

async function loadMediabunny(library) {
  const api = library || await import('https://cdn.jsdelivr.net/npm/mediabunny@1.66.5/+esm');
  for (const name of ['Input', 'ALL_FORMATS', 'BlobSource', 'VideoSampleSink']) {
    if (api[name] == null) throw new Error('Mediabunny API is missing ' + name + '.');
  }
  for (const name of ['Input', 'BlobSource', 'VideoSampleSink']) {
    if (typeof api[name] !== 'function') throw new TypeError('Mediabunny ' + name + ' export is not a constructor.');
  }
  return api;
}

export async function openLocalVideoAsset({
  file, library, signal, maxFileBytes = 1024 * 1024 * 1024
} = {}) {
  if (!file || typeof file.slice !== 'function' || !Number.isFinite(file.size)) {
    throw new TypeError('A local video File or Blob is required.');
  }
  if (!Number.isSafeInteger(maxFileBytes) || maxFileBytes < 1 || file.size > maxFileBytes) {
    throw new RangeError('Video file exceeds the configured local input size limit.');
  }
  if (signal?.aborted) throw new DOMException('Video decoding was cancelled.', 'AbortError');
  const api = await loadMediabunny(library);
  if (signal?.aborted) throw new DOMException('Video decoding was cancelled.', 'AbortError');
  const input = new api.Input({ formats: api.ALL_FORMATS, source: new api.BlobSource(file) });
  let abortHandler;
  try {
    abortHandler = () => input.dispose();
    signal?.addEventListener('abort', abortHandler, { once: true });
    if (signal?.aborted) throw new DOMException('Video decoding was cancelled.', 'AbortError');
    if (!(await input.canRead())) throw new Error('Mediabunny cannot read this local video format.');
    const track = await input.getPrimaryVideoTrack();
    if (!track) throw new Error('The selected source does not contain a readable video track.');
    if (!(await track.canDecode())) throw new Error('This browser cannot decode the selected video codec.');
    const [duration, firstTimestamp, width, height] = await Promise.all([
      track.computeDuration(),
      track.getFirstTimestamp(),
      track.getDisplayWidth(),
      track.getDisplayHeight()
    ]);
    if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(firstTimestamp) ||
        firstTimestamp < 0 || firstTimestamp >= duration ||
        !Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
      throw new Error('The primary video track has invalid timing or dimensions.');
    }
    // Mediabunny computeDuration() is the track end timestamp, not necessarily
    // the playable duration when a file has a non-zero first presentation time.
    const playableDuration = duration - firstTimestamp;
    if (!Number.isFinite(playableDuration) || playableDuration <= 0) {
      throw new Error('The primary video track has no positive playable duration.');
    }
    const sink = new api.VideoSampleSink(track);
    let disposed = false;
    const dispose = () => {
      if (disposed) return;
      disposed = true;
      signal?.removeEventListener('abort', abortHandler);
      input.dispose();
    };
    return {
      input,
      track,
      sink,
      duration: playableDuration,
      endTimestamp: duration,
      firstTimestamp,
      width,
      height,
      dispose
    };
  } catch (error) {
    signal?.removeEventListener('abort', abortHandler);
    input.dispose();
    throw error;
  }
}

/**
 * Create a sorted timestamp iterator for one timeline segment.
 * Each yielded sample must be closed by the consumer after drawing.
 */
export function createVideoFrameIterator(videoAsset, sourceTimestamps) {
  if (!videoAsset?.sink || typeof videoAsset.sink.samplesAtTimestamps !== 'function') {
    throw new TypeError('A decoded Mediabunny video sink is required.');
  }
  if (!Array.isArray(sourceTimestamps) || sourceTimestamps.length === 0) {
    throw new TypeError('At least one source timestamp is required.');
  }
  let previous = -Infinity;
  const timestamps = sourceTimestamps.map((value, index) => {
    const timestamp = Number(value);
    if (!Number.isFinite(timestamp)) throw new RangeError('Source timestamp ' + index + ' is not finite.');
    if (timestamp < previous) throw new RangeError('Source timestamps must be sorted in presentation order.');
    if (timestamp < 0 || timestamp >= videoAsset.duration) {
      throw new RangeError('A source timestamp is outside the playable video duration.');
    }
    previous = timestamp;
    // Timeline source times are relative to the first presented frame. Convert
    // them to the absolute presentation timestamps expected by Mediabunny.
    return videoAsset.firstTimestamp + timestamp;
  });
  return videoAsset.sink.samplesAtTimestamps(timestamps);
}
