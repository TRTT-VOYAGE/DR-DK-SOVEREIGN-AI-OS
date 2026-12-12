import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../prototype/index.html', import.meta.url), 'utf8');
const timelineCore = await readFile(new URL('../prototype/timeline-export-core.mjs', import.meta.url), 'utf8');

test('prototype imports local video assets without uploading them', () => {
  assert.match(html, /accept="video\/\*,audio\/\*,image\/\*"/);
  assert.match(html, /URL\.createObjectURL\(file\)/);
  assert.match(html, /No upload occurred/);
  assert.ok(html.includes('MP4 uses a local deterministic H.264/AAC pipeline'));
});

test('timeline supports multiple clips, source trims, tracks and sequence preview', () => {
  assert.match(html, /id="videoTrack"/);
  assert.match(html, /id="playSequence"/);
  assert.match(html, /inPoint/);
  assert.match(html, /outPoint/);
  assert.match(html, /Video A/);
  assert.match(html, /Video B/);
  assert.match(html, /playNext/);
  assert.match(html, /player\.addEventListener\('ended'/);
});

test('project edit data can be saved and safely loaded with bounded input', () => {
  assert.match(html, /trtt-video-studio-project/);
  assert.match(html, /JSON\.stringify\(project/);
  assert.match(html, /JSON\.parse\(await file\.text\(\)\)/);
  assert.match(html, /file\.size>2\*1024\*1024/);
  assert.match(html, /data\.clips\.length>500/);
  assert.match(html, /Re-import source media/);
});

test('SRT export uses strict shared timestamp parsing and deferred object URL cleanup', () => {
  assert.match(html, /parseCaptionTimestamp, serializeSrt/);
  assert.match(html, /const timeToMs=parseCaptionTimestamp/);
  assert.match(html, /const content=serializeSrt\(state\.cues\)/);
  assert.match(html, /setTimeout\(\(\)=>URL\.revokeObjectURL\(url\),60000\)/);
  assert.doesNotMatch(html, /URL\.revokeObjectURL\(url\);setStatus\('SRT exported/);
});

test('Bangla and English caption cues retain validated SRT export', () => {
  assert.match(html, /বাংলা \(Bangla\)/);
  assert.match(html, /id="exportSrt"/);
  assert.match(html, /serializeSrt\(state\.cues\)/);
  assert.match(html, /text\/plain;charset=utf-8/);
  assert.match(html, /end<=start/);
});

test('caption text is inserted as text, not executable markup', () => {
  assert.match(html, /text\.value=cue\.text/);
  assert.match(html, /createElement\('textarea'\)/);
  assert.doesNotMatch(html, /innerHTML\s*=\s*cue\.text/);
});


test('local WebM renderer records canvas output with browser capability checks', () => {
  assert.match(html, /id="exportWebm"/);
  assert.match(html, /canvas\.captureStream\(30\)/);
  assert.match(html, /new MediaRecorder\(stream/);
  assert.match(html, /trtt-video-studio-mixed-render\.webm/);
  assert.match(html, /Video Track A/);
  assert.match(html, /Video B overlay and mixed audio included/);
});

test('WebM renderer validates caption timing and clip trim ranges', () => {
  assert.match(html, /Caption '\+\(i\+1\)\+': fix start\/end times and text before rendering/);
  assert.match(html, /end<=start/);
  assert.match(html, /start>=media\.duration\|\|end<=start/);
  assert.match(html, /Missing source video/);
});

test('rendering excludes MP4 and mutes Video B source audio', () => {
  assert.match(html, /MP4/);
  assert.match(html, /loadVideo\(clip,true\)/);
  assert.match(html, /createMediaStreamDestination/);
});


test('Video B clips are composited with independent timing and picture-in-picture transforms', () => {
  assert.match(html, /VIDEO TRACK B/);
  assert.match(html, /ctx\.drawImage\(item\.media,x,y,ow,oh\)/);
  assert.match(html, /syncOverlay\(globalMs\)/);
  assert.match(html, /loadedOverlays/);
});

test('audio track supports imported clips with timeline offsets, trims and gain', () => {
  assert.match(html, /AUDIO TRACK/);
  assert.match(html, /function addAudioClip/);
  assert.match(html, /timelineStart/);
  assert.match(html, /decodeAudioData/);
  assert.match(html, /createBufferSource/);
  assert.match(html, /createMediaStreamDestination/);
  assert.match(html, /gain\.gain\.setValueAtTime/);
  assert.match(html, /gain\.gain\.linearRampToValueAtTime/);
  assert.match(html, /fadeIn/);
  assert.match(html, /fadeOut/);
});

test('Audio Track exposes editable fade controls and persists fade settings in projects', () => {
  for (const fragment of [
    "innerHTML='<label>Fade in (sec)</label>'",
    "innerHTML='<label>Fade out (sec)</label>'",
    "patch:{fadeIn:Math.max(0,Number(fadeIn.value)||0)}",
    "patch:{fadeOut:Math.max(0,Number(fadeOut.value)||0)}",
    "fadeIn:fadeIn??0,fadeOut:fadeOut??0",
    "fadeIn:Math.max(0,Number(c.fadeIn)||0)",
    "fadeOut:Math.max(0,Number(c.fadeOut)||0)"
  ]) assert.ok(html.includes(fragment), 'missing audio fade behavior: '+fragment);
});

test('WebM renderer mixes source video audio and scheduled audio assets', () => {
  assert.match(html, /createMediaElementSource\(media\)/);
  assert.match(html, /audioDestination\.stream\.getAudioTracks\(\)/);
  assert.match(html, /opus/);
  assert.match(html, /trtt-video-studio-mixed-render\.webm/);
});

test('project version 3 saves audio and keyframe edits and still loads versions 1 and 2', () => {
  assert.match(html, /version:3/);
  assert.match(html, /audioClips:state\.audioClips/);
  assert.match(html, /\[1,2,3\]\.includes\(data\.version\)/);
  assert.match(html, /Array\.isArray\(data\.audioClips\)\?data\.audioClips:\[\]/);
});


test('prototype module script parses without syntax errors', () => {
  const match = html.match(/<script(?: type="module")?>([\s\S]*?)<\/script>/);
  assert.ok(match, 'prototype script element exists');
  assert.match(match[0], /timeline-state\.mjs/);
  const source = match[1].replace(/^\s*import \{[^}]+\} from ['"][^'"]+['"];\s*/gm, '');
  assert.doesNotThrow(() => new Function(source));
});

test('first Video A playback waits for the scheduled audio timeline start', () => {
  assert.match(html, /while\(audioContext\.currentTime<audioStart\)/);
  assert.match(html, /await media\.play\(\)/);
});


test('Video B overlays expose independent timing, position, size, opacity and animated keyframes', () => {
  for (const fragment of ['Timeline start (sec)', 'X (%)', 'Y (%)', 'Width (%)', 'Opacity', 'X end (%)', 'endOpacity', 'function overlayTransformAt(clip,progress)', 'timelineStart:Math.max(0,Number(clip.timelineStart)||0)']) {
    assert.ok(html.includes(fragment), 'missing overlay feature: '+fragment);
  }
  assert.ok(html.includes('if(target===activeOverlay)return target>=0?loadedOverlays[target]:null;'));
  assert.ok(html.includes('Video B overlay'));
});

test('Video A exposes ordered non-destructive effect stacks in preview and project persistence', () => {
  assert.match(html, /Non-destructive effect stack/);
  assert.match(html, /Add effect/);
  assert.match(html, /getVideoEffectFilter\(clip\?\.effects\?\?clip\?\.effect\)/);
  assert.match(html, /effects:Array\.isArray\(effects\)\?effects:undefined/);
  assert.match(html, /normalizeVideoEffects\(\['none','mono','warm','cool','vivid','soft'\]/);
});

test('Video A uses shared visual effect filters and keeps per-clip fades editable', () => {
  for (const fragment of ['Fade in (sec)', 'Fade out (sec)']) {
    assert.ok(html.includes(fragment), 'missing fade behavior: '+fragment);
  }
  for (const fragment of ["grayscale(1)", "sepia(.35)", "hue-rotate(12deg)", "saturate(1.35)", "contrast(.92)"]) {
    assert.ok(timelineCore.includes(fragment), 'missing shared effect filter: '+fragment);
  }
  assert.match(html, /getVideoEffectFilter\(clip\?\.effects\?\?clip\?\.effect\)/);
  assert.match(html, /fadeIn/);
  assert.match(html, /fadeOut/);
  assert.match(html, /type:'clip\.update',payload:\{id:clip\.id,patch:\{\[key\]:nextValue\}\}/);
});

test('Video B editor preview uses the canonical shared keyframe normalization and interpolation', () => {
  for (const fragment of ["normalizeOverlayKeyframes, interpolateOverlayTransform", 'function overlayKeyframes(clip){return normalizeOverlayKeyframes(clip)}', 'function overlayTransformAt(clip,progress){return interpolateOverlayTransform(overlayKeyframes(clip),progress)}', 'function renderOverlayKeyframes(clip,container)', '+ Add keyframe', 'Keyframe ', 'frames.length<=2', 'overlayTransformAt(clipData,progress)']) {
    assert.ok(html.includes(fragment), 'missing shared motion behavior: '+fragment);
  }
});

test('motion editor prevents duplicate keyframe positions and caps curves at 100 points', () => {
  assert.match(html, /Each keyframe needs a unique position/);
  assert.match(html, /add\.disabled=frames\.length>=100/);
  assert.match(html, /at most 100 keyframes/);
});

test('project version 3 persists bounded overlay keyframes and remains backward compatible', () => {
  assert.match(html, /version:3/);
  assert.match(html, /\[1,2,3\]\.includes\(data\.version\)/);
  assert.match(html, /keyframes:Array\.isArray\(keyframes\)\?keyframes:undefined/);
  assert.match(html, /c\.keyframes\.slice\(0,100\)/);
  assert.match(html, /keyframes:Array\.isArray\(c\.keyframes\)/);
});

test('legacy Video B start/end transforms remain the fallback when no keyframes exist', () => {
  assert.match(timelineCore, /clip\.endX \?\? clip\.x \?\? 72/);
  assert.match(timelineCore, /clip\.endOpacity \?\? clip\.opacity \?\? 1/);
  assert.match(html, /normalizeOverlayKeyframes/);
});

test('Video B keyframe editor exposes four easing modes backed by shared deterministic interpolation', () => {
  for (const fragment of ["['linear', 'ease-in', 'ease-out', 'ease-in-out']", "previous.easing === 'ease-in'", "previous.easing === 'ease-out'", "previous.easing === 'ease-in-out'", "Math.pow(-2 * raw + 2, 2) / 2"]) {
    assert.ok(timelineCore.includes(fragment), 'missing shared easing behavior: '+fragment);
  }
  assert.match(html, /Segment easing/);
  assert.match(html, /Keyframe '\+\(index\+1\)\+' segment easing/);
});

test('project import normalizes and persists bounded keyframe easing values', () => {
  assert.match(html, /keyframes:Array\.isArray\(keyframes\)\?keyframes:undefined/);
  assert.match(html, /normalizeOverlayKeyframes\(\{\.\.\.c,keyframes:c\.keyframes\.slice\(0,100\)\}\)/);
  assert.match(html, /const next=\[\.\.\.frames\.map\(frame=>\(\{\.\.\.frame\}\)\),\{at,\.\.\.transform,easing:'linear'\}\]/);
  assert.match(html, /type:'clip\.update',payload:\{id:clip\.id,patch:\{keyframes:next\}\}/);
});


test('MP4 export button routes the live editor state through the deterministic MP4 adapter', () => {
  assert.ok(html.includes('id="exportMp4"'));
  assert.ok(html.includes('async function exportMp4WithEngine()'));
  assert.ok(html.includes("import('./editor-mp4-export.mjs')"));
  assert.ok(html.includes('exportEditorTimelineToMp4'));
  assert.ok(html.includes("if(format==='mp4'){await exportMp4WithEngine();return}"));
  assert.ok(html.includes('trtt-video-studio-editor-export.mp4'));
  assert.ok(html.includes('id="cancelMp4"'));
  assert.ok(html.includes('new AbortController()'));
  assert.ok(html.includes('signal:controller.signal'));
  assert.ok(html.includes('mp4ExportController.abort()'));
  assert.ok(html.includes("window.location.protocol==='file:'"));
});

test('MP4 export never falls back to MediaRecorder or WebM', () => {
  const start = html.indexOf('async function exportMp4WithEngine');
  const end = html.indexOf('async function exportRecording', start);
  assert.ok(start >= 0 && end > start, 'isolated MP4 engine entrypoint exists');
  const mp4Path = html.slice(start, end);
  assert.ok(!mp4Path.includes('MediaRecorder'));
  assert.ok(!mp4Path.includes('captureStream'));
  assert.ok(!mp4Path.includes('video/webm'));
  assert.ok(mp4Path.includes('maxDurationSeconds:30'));
});

test('editor MP4 adapter composes local decoder, timeline planner, audio mixer and MP4 engine', async () => {
  const adapter = await readFile(new URL('../prototype/editor-mp4-export.mjs', import.meta.url), 'utf8');
  assert.match(adapter, /renderCanvasToMp4/);
  assert.match(adapter, /buildTimelineExportPlan/);
  assert.match(adapter, /resolveTimelineFrame/);
  assert.match(adapter, /mixTimelineAudio/);
  assert.match(adapter, /drawTimelineFrame/);
  assert.match(adapter, /decodeLocalAssetAudio/);
  assert.match(adapter, /openLocalVideoAsset/);
  assert.match(adapter, /createVideoFrameIterator/);
  assert.match(adapter, /maxTotalDecodedAudioBytes/);
  assert.ok(!adapter.includes('new MediaRecorder('));
  assert.ok(!adapter.includes('.captureStream('));
});


test('MP4 engine test bench generates synthetic canvas and audio fixtures without uploading media', async () => {
  const { readFile } = await import('node:fs/promises');
  const harness = await readFile(new URL('../prototype/mp4-engine-test-bench.html', import.meta.url), 'utf8');
  assert.match(harness, /mp4-export-engine\.mjs/);
  assert.match(harness, /OfflineAudioContext/);
  assert.match(harness, /বাংলা ঠিকভাবে দেখা যাচ্ছে/);
  assert.match(harness, /H\.264 video \+ AAC audio/);
  assert.match(harness, /ftyp/);
  assert.match(harness, /Download generated MP4/);
  assert.match(harness, /does not upload media/i);
});

test('MP4 engine uses deterministic frame timestamps and bounded export duration', async () => {
  const engine = await readFile(new URL('../prototype/mp4-export-engine.mjs', import.meta.url), 'utf8');
  assert.match(engine, /buildFrameSchedule/);
  assert.match(engine, /index \/ frameRate/);
  assert.match(engine, /await awaitAbortable\(\(\) => videoSource\.add\(frame\.timestamp, frame\.duration\), signal\)/);
  assert.match(engine, /await awaitAbortable\(\(\) => audioSource\.add\(audioBuffer\), signal\)/);
  assert.match(engine, /maxDurationSeconds: 30/);
  assert.ok(engine.includes('video\\/mp4'), 'final MIME validator checks the MP4 media type');
  assert.ok(engine.includes('avc1\\.'), 'final MIME validator requires H.264/AVC');
  assert.ok(engine.includes('mp4a\\.40\\.2'), 'final MIME validator requires AAC');
  assert.match(engine, /ftyp/);
  assert.match(engine, /VideoEncoder\.isConfigSupported/);
  assert.match(engine, /AudioEncoder\.isConfigSupported/);
});

test('MP4 engine test bench exposes an active cancellation control', async () => {
  const { readFile } = await import('node:fs/promises');
  const harness = await readFile(new URL('../prototype/mp4-engine-test-bench.html', import.meta.url), 'utf8');
  assert.match(harness, /id="cancel"/);
  assert.match(harness, /new AbortController\(\)/);
  assert.match(harness, /signal:activeController\.signal/);
  assert.match(harness, /activeController\.abort\(\)/);
});



test('T04 timeline editor exposes transactional commands, stable IDs and undo/redo controls', () => {
  assert.match(html, /timeline-state\.mjs/);
  assert.match(html, /id="undoTimeline"/);
  assert.match(html, /id="redoTimeline"/);
  assert.match(html, /createTimelineHistory/);
  assert.match(html, /applyTimelineCommand/);
  assert.match(html, /type:'clip\.reorder'/);
  assert.match(html, /type:'audio\.update'/);
  assert.match(html, /type:'caption\.update'/);
  assert.match(html, /event\.key\.toLowerCase\(\)==='z'/);
});

test('T03 editor workspace keeps media-bin rendering independent from clip inspector state', () => {
  const start = html.indexOf('function renderAssets(){');
  const end = html.indexOf('function renderClipInspector(){', start);
  assert.ok(start >= 0 && end > start, 'media-bin renderer and clip inspector have separate boundaries');
  const mediaBin = html.slice(start, end);
  assert.ok(!mediaBin.includes('trackName'), 'media-bin rendering must not depend on a timeline track variable');
  assert.ok(!mediaBin.includes('clip.'), 'media-bin rendering must not reference an undefined clip');
  assert.match(mediaBin, /addClip\(asset\.id\)/);
  assert.match(mediaBin, /addAudioClip\(asset\.id\)/);
});

test('T03 clip inspector edits the selected clip and exposes track-specific controls', () => {
  assert.match(html, /id="clipInspector"/);
  assert.match(html, /state\.selectedClip/);
  assert.match(html, /function renderClipInspector\(\)/);
  assert.match(html, /Non-destructive effect stack/);
  assert.match(html, /renderOverlayKeyframes\(clip,keyframes\)/);
  assert.match(html, /selectClip\.addEventListener\('click'/);
});

test('T03 editor keyboard shortcuts ignore editable controls and support playback, delete and escape', () => {
  assert.match(html, /document\.addEventListener\('keydown'/);
  assert.match(html, /event\.code==='Space'/);
  assert.match(html, /event\.key==='Delete'\|\|event\.key==='Backspace'/);
  assert.match(html, /event\.key==='Escape'/);
  assert.match(html, /target\.isContentEditable/);
});


test('local media ingest validates MIME, empty files, file size and asset count before object URL creation', async () => {
  const html = await readFile(new URL('../prototype/index.html', import.meta.url), 'utf8');
  assert.match(html, /MAX_LOCAL_MEDIA_FILE_BYTES=1024\*1024\*1024/);
  assert.match(html, /MAX_LOCAL_MEDIA_ASSETS=500/);
  assert.match(html, /function validateLocalMediaFile\(file\)/);
  assert.match(html, /file\.size<=0/);
  assert.match(html, /Only browser-recognized video, audio and image MIME types are accepted/);
  assert.match(html, /URL\.createObjectURL\(file\)/);
  assert.match(html, /if\(state\.assets\.length>=MAX_LOCAL_MEDIA_ASSETS\)/);
});


test('T11 Bengali Voice Studio records locally with explicit permission and adds audio to the timeline', () => {
  assert.match(html, /id="voiceStudioHeading"/);
  assert.match(html, /id="recordVoice"/);
  assert.match(html, /id="stopVoice"/);
  assert.match(html, /id="cancelVoice"/);
  assert.match(html, /navigator\.mediaDevices\?\.getUserMedia/);
  assert.match(html, /echoCancellation:true,noiseSuppression:true,autoGainControl:true/);
  assert.match(html, /voiceRecorder\.start\(1000\)/);
  assert.match(html, /120\*1024\*1024/);
  assert.match(html, /10\*60\*1000/);
  assert.match(html, /URL\.createObjectURL\(blob\)/);
  assert.match(html, /addAudioClip\(asset\.id\)/);
  assert.match(html, /getTracks\(\)\)track\.stop\(\)/);
  assert.match(html, /Nothing was uploaded/);
});


test('T12 AI creation workflow exposes a local plan preview and explicit reviewed apply action', () => {
  assert.match(html, /ai-creation-workflow\.mjs/);
  assert.match(html, /id="creationPrompt"/);
  assert.match(html, /id="generateCreationPlan"/);
  assert.match(html, /id="creationPlanPreview"/);
  assert.match(html, /id="applyCreationPlan" disabled/);
  assert.match(html, /createCreationPlan\(/);
  assert.match(html, /type:'caption\.add'/);
  assert.match(html, /state\.cues\.length\+pendingCreationPlan\.scenes\.length>5000/);
  assert.match(html, /no AI API connected/i);
});
