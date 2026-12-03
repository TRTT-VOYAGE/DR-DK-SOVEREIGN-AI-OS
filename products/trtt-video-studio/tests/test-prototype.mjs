import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../prototype/index.html', import.meta.url), 'utf8');

test('prototype imports local video assets without uploading them', () => {
  assert.match(html, /accept="video\/\*,audio\/\*,image\/\*"/);
  assert.match(html, /URL\.createObjectURL\(file\)/);
  assert.match(html, /No upload occurred/);
  assert.match(html, /does not render or export an MP4/);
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

test('Bangla and English caption cues retain validated SRT export', () => {
  assert.match(html, /বাংলা \(Bangla\)/);
  assert.match(html, /id="exportSrt"/);
  assert.match(html, /msToSrt/);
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
  assert.match(html, /trtt-video-studio-render\.webm/);
  assert.match(html, /Video Track A/);
  assert.match(html, /silent video exported/);
});

test('WebM renderer validates caption timing and clip trim ranges', () => {
  assert.match(html, /Caption '\+\(i\+1\)\+': fix start\/end times and text before rendering/);
  assert.match(html, /end<=start/);
  assert.match(html, /start>=media\.duration\|\|end<=start/);
  assert.match(html, /Missing source media/);
});

test('rendering clearly excludes MP4 and audio mixing', () => {
  assert.match(html, /does not create MP4/);
  assert.match(html, /Local silent video exported/);
  assert.match(html, /media\.muted=true/);
  assert.doesNotMatch(html, /audioContext\.createMediaStreamDestination/);
});
