import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../prototype/index.html', import.meta.url), 'utf8');

test('prototype declares a local-only video preview and safe media selection', () => {
  assert.match(html, /accept="video\/\*"/);
  assert.match(html, /URL\.createObjectURL\(file\)/);
  assert.match(html, /Local browser preview/);
  assert.match(html, /does not provide AI transcription or MP4 rendering/);
});

test('prototype supports editable caption cues and SRT export', () => {
  assert.match(html, /id="addCue"/);
  assert.match(html, /id="exportSrt"/);
  assert.match(html, /msToSrt/);
  assert.match(html, /text\/plain;charset=utf-8/);
  assert.match(html, /end<=start/);
});

test('caption text is inserted as text, not executable markup', () => {
  assert.match(html, /caption\.value=cue\.text/);
  assert.match(html, /createElement\('textarea'\)/);
  assert.doesNotMatch(html, /innerHTML\s*=\s*cue\.text/);
});
