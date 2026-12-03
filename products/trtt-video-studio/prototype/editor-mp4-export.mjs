/**
 * Editor-to-MP4 integration adapter.
 *
 * Converts the current local editor state into a deterministic timeline plan,
 * decodes local media tracks with Mediabunny, builds a single aligned audio
 * mix, then renders composited VideoSample frames through the MP4 engine.
 * No media is uploaded and no MediaRecorder real-time clock is used.
 */
import { renderCanvasToMp4 } from './mp4-export-engine.mjs';
import {
  buildTimelineExportPlan,
  resolveTimelineFrame,
  mixTimelineAudio,
  drawTimelineFrame
} from './timeline-export-core.mjs';
import { decodeLocalAssetAudio } from './mediabunny-audio-decoder.mjs';
import {
  openLocalVideoAsset,
  createVideoFrameIterator
} from './mediabunny-video-decoder.mjs';

const MEDIABUNNY_URL = 'https://cdn.jsdelivr.net/npm/mediabunny@1.66.5/+esm';

function parseEditorTime(value) {
  const parts = String(value ?? '').trim().replace(',', '.').split(':');
  if (parts.length !== 3 || parts.some(part => !/^\d+(?:\.\d+)?$/.test(part))) {
    throw new RangeError('Caption time must use HH:MM:SS.mmm format.');
  }
  const [hours, minutes, seconds] = parts.map(Number);
  if (minutes >= 60 || seconds >= 60) throw new RangeError('Caption minutes and seconds must be below 60.');
  return Math.round((hours * 3600 + minutes * 60 + seconds) * 1000);
}

function requireLocalFile(asset) {
  if (!asset?.id || !asset.file || typeof asset.file.slice !== 'function') {
    throw new Error('A timeline source asset is missing its original local File. Re-import the media and relink the clip.');
  }
  return asset.file;
}

async function loadLibrary() {
  const api = await import(MEDIABUNNY_URL);
  for (const name of ['Input', 'ALL_FORMATS', 'BlobSource', 'VideoSampleSink', 'AudioBufferSink']) {
    if (api[name] == null) throw new Error('Mediabunny 1.66.5 is missing required export ' + name + '.');
  }
  return api;
}

function checkAbort(signal) {
  if (signal?.aborted) throw new DOMException('MP4 export cancelled.', 'AbortError');
}

function cueData(cues) {
  return cues.map((cue, index) => ({
    startMs: parseEditorTime(cue.start),
    endMs: parseEditorTime(cue.end),
    text: String(cue.text ?? '').trim(),
    sourceIndex: index
  }));
}

/**
 * Export the live editor state as an H.264/AAC MP4.
 *
 * maxDurationSeconds remains 30 seconds for the browser-memory prototype.
 * This is intentionally a fail-closed browser pipeline, not the future cloud
 * render-worker implementation.
 */
export async function exportEditorTimelineToMp4({
  state, canvas, audioContext, fontFamily = 'sans-serif',
  signal, onProgress = () => {}, maxDurationSeconds = 30,
  library: injectedLibrary
} = {}) {
  if (!state || !Array.isArray(state.assets) || !Array.isArray(state.clips) ||
      !Array.isArray(state.audioClips) || !Array.isArray(state.cues)) {
    throw new TypeError('A complete local Video Studio editor state is required.');
  }
  if (!canvas || typeof canvas.getContext !== 'function') throw new TypeError('A render canvas is required.');
  if (!audioContext || typeof audioContext.createBuffer !== 'function') throw new TypeError('An AudioContext is required.');
  checkAbort(signal);

  const videoClips = state.clips.filter(clip => clip.track === 'A');
  const overlayClips = state.clips.filter(clip => clip.track === 'B');
  if (!videoClips.length) throw new Error('Add at least one clip to Video Track A before rendering MP4.');
  const assetsById = new Map(state.assets.map(asset => [asset.id, asset]));
  const videoAssetIds = [...new Set([...videoClips, ...overlayClips].map(clip => clip.assetId))];
  const audioAssetIds = [...new Set(state.audioClips.map(clip => clip.assetId))];
  const allAssetIds = [...new Set([...videoAssetIds, ...audioAssetIds])];
  for (const assetId of allAssetIds) {
    if (!assetsById.has(assetId)) throw new Error('A timeline clip refers to missing local asset ' + assetId + '.');
    requireLocalFile(assetsById.get(assetId));
  }

  onProgress({ stage: 'loading-decoder', fraction: 0 });
  const library = injectedLibrary || await loadLibrary();
  checkAbort(signal);

  const videoAssets = new Map();
  const assetDurations = {};
  const decodedAudio = {};
  const iterators = new Map();
  let totalDecodedAudioBytes = 0;
  const maxTotalDecodedAudioBytes = 256 * 1024 * 1024;
  try {
    for (let index = 0; index < videoAssetIds.length; index += 1) {
      checkAbort(signal);
      const assetId = videoAssetIds[index];
      const asset = assetsById.get(assetId);
      if (asset.kind !== 'video') throw new Error('Video timeline clips must reference video assets.');
      const decoder = await openLocalVideoAsset({
        file: requireLocalFile(asset), library, signal
      });
      videoAssets.set(assetId, decoder);
      assetDurations[assetId] = decoder.duration;
      onProgress({ stage: 'inspect-video', completed: index + 1, total: videoAssetIds.length });
    }

    for (let index = 0; index < allAssetIds.length; index += 1) {
      checkAbort(signal);
      const assetId = allAssetIds[index];
      const asset = assetsById.get(assetId);
      const videoDecoder = videoAssets.get(assetId);
      const decoded = await decodeLocalAssetAudio({
        file: requireLocalFile(asset),
        mediaDurationSeconds: videoDecoder?.duration,
        mediaStartTimestamp: videoDecoder ? videoDecoder.firstTimestamp : null,
        audioContext,
        library,
        signal,
        maxDecodedBytes: 128 * 1024 * 1024,
        onProgress: progress => onProgress({
          stage: 'decode-audio',
          assetId,
          fraction: progress.fraction
        })
      });
      if (audioAssetIds.includes(assetId) && !decoded.hasAudio) {
        throw new Error('Audio Track source "' + asset.name + '" contains no decodable audio track.');
      }
      totalDecodedAudioBytes += decoded.audioBuffer.length * decoded.audioBuffer.numberOfChannels * Float32Array.BYTES_PER_ELEMENT;
      if (totalDecodedAudioBytes > maxTotalDecodedAudioBytes) {
        throw new RangeError('The combined decoded audio exceeds the 256 MiB browser memory budget.');
      }
      decodedAudio[assetId] = decoded.audioBuffer;
      if (!videoDecoder) assetDurations[assetId] = decoded.sourceDuration;
      onProgress({ stage: 'decode-audio', completed: index + 1, total: allAssetIds.length });
    }

    checkAbort(signal);
    const plan = buildTimelineExportPlan({
      videoClips,
      overlayClips,
      audioClips: state.audioClips,
      captionCues: cueData(state.cues),
      assetDurations,
      frameRate: 30,
      maxDurationSeconds
    });
    const audioMix = mixTimelineAudio({
      plan,
      decodedAudio,
      audioContext,
      outputChannels: 2,
      limiterCeiling: 0.98
    });
    onProgress({ stage: 'audio-mix', fraction: 1, segments: audioMix.segmentsMixed });

    const frameEntries = Array.from({ length: plan.frameCount }, (_, index) =>
      resolveTimelineFrame(plan, index / plan.frameRate)
    );
    const requestsBySegment = new Map();
    const addRequest = (segmentId, assetId, sourceTime) => {
      if (!requestsBySegment.has(segmentId)) requestsBySegment.set(segmentId, { assetId, timestamps: [] });
      requestsBySegment.get(segmentId).timestamps.push(sourceTime);
    };
    for (const frame of frameEntries) {
      addRequest(frame.base.id, frame.base.assetId, frame.base.sourceTime);
      for (const overlay of frame.overlays) addRequest(overlay.id, overlay.assetId, overlay.sourceTime);
    }
    for (const [segmentId, request] of requestsBySegment) {
      const decoder = videoAssets.get(request.assetId);
      if (!decoder) throw new Error('No video decoder is available for timeline segment ' + segmentId + '.');
      iterators.set(segmentId, createVideoFrameIterator(decoder, request.timestamps));
    }

    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('A 2D canvas context is unavailable.');
    const font = '600 40px ' + fontFamily;
    const blob = await renderCanvasToMp4({
      canvas,
      durationSeconds: plan.duration,
      audioBuffer: audioMix.audioBuffer,
      frameRate: plan.frameRate,
      maxDurationSeconds,
      library,
      signal,
      onProgress: progress => onProgress({
        stage: 'encode-mp4',
        completed: progress.completed,
        total: progress.total,
        fraction: progress.fraction
      }),
      drawFrame: async (_timestamp, frameIndex) => {
        checkAbort(signal);
        const frame = frameEntries[frameIndex];
        const baseIterator = iterators.get(frame.base.id);
        const baseResult = await baseIterator.next();
        if (baseResult.done || !baseResult.value) throw new Error('Video decoder returned no base frame at output frame ' + frameIndex + '.');
        const baseSample = baseResult.value;
        const overlaySamples = new Map();
        try {
          for (const overlay of frame.overlays) {
            const iterator = iterators.get(overlay.id);
            const result = await iterator.next();
            if (result.done || !result.value) throw new Error('Video decoder returned no overlay frame for ' + overlay.id + '.');
            overlaySamples.set(overlay.id, result.value);
          }
          drawTimelineFrame({
            context,
            width: canvas.width,
            height: canvas.height,
            frame,
            baseMedia: baseSample,
            overlayMedia: overlaySamples,
            font,
            locale: 'bn'
          });
        } finally {
          baseSample.close();
          for (const sample of overlaySamples.values()) sample.close();
        }
      }
    });
    onProgress({ stage: 'complete', fraction: 1, bytes: blob.size });
    return { blob, plan, audioMix };
  } finally {
    for (const iterator of iterators.values()) {
      try { await iterator.return?.(); } catch { /* preserve the render failure */ }
    }
    for (const decoder of videoAssets.values()) {
      try { decoder.dispose(); } catch { /* preserve the render failure */ }
    }
  }
}
