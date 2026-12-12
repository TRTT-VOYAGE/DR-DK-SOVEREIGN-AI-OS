'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const htmlPath = path.join(__dirname, '..', 'modules', 'tools', 'uuid-forge', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const scriptMatch = html.match(/<script\b[^>]*>([\s\S]*?)<\/script>/i);
assert.ok(scriptMatch, 'page must contain one inline script');
const script = scriptMatch[1];

function makeHarness({ secure = true } = {}) {
  let sequence = 0;
  const elements = new Map();
  const created = [];
  const revoked = [];
  const document = {
    getElementById(id) {
      if (!elements.has(id)) {
        elements.set(id, {
          value: id === 'qtySlider' ? '5' : '',
          textContent: '',
          classList: { add() {}, remove() {} },
          addEventListener() {},
          click() {},
          setAttribute() {}
        });
      }
      return elements.get(id);
    },
    querySelectorAll() { return []; },
    createElement() {
      return { href: '', download: '', click() { created.push({ href: this.href, download: this.download }); } };
    }
  };
  const context = {
    document,
    crypto: secure ? {
      randomUUID() {
        sequence += 1;
        return '00000000-0000-4000-8000-' + String(sequence).padStart(12, '0');
      }
    } : undefined,
    navigator: { clipboard: { writeText: async () => undefined } },
    Blob: class Blob { constructor(parts, options) { this.parts = parts; this.options = options; } },
    URL: {
      createObjectURL() { return 'blob:uuid-forge-test'; },
      revokeObjectURL(value) { revoked.push(value); }
    },
    setTimeout(callback) { callback(); return 1; }
  };
  vm.createContext(context);
  vm.runInContext(script, context);
  return { context, elements, created, revoked };
}

test('standalone page is complete, dependency-free and does not transmit or persist input', () => {
  assert.match(html, /<\/html>\s*$/i);
  assert.doesNotMatch(html, /<script[^>]+src=/i);
  assert.doesNotMatch(html, /<link[^>]+href=/i);
  assert.doesNotMatch(html, /\b(fetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB)\b/i);
  assert.match(html, /crypto\.randomUUID\(\)/);
  assert.doesNotThrow(() => new vm.Script(script));
});

test('generates five valid, distinct lowercase UUID v4 values by default', () => {
  const { elements } = makeHarness();
  const lines = elements.get('uuidOut').value.split('\n');
  assert.equal(lines.length, 5);
  assert.equal(new Set(lines).size, 5);
  for (const value of lines) assert.match(value, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test('supports uppercase, compact and TRTT-prefixed UUID display formats', () => {
  const { context, elements } = makeHarness();
  const button = { classList: { add() {} } };
  context.setMode('upper', button);
  assert.ok(elements.get('uuidOut').value.split('\n').every(value => /^[0-9A-F-]+$/.test(value)));
  context.setMode('compact', button);
  assert.ok(elements.get('uuidOut').value.split('\n').every(value => /^[0-9A-F]{32}$/.test(value)));
  context.setMode('trtt', button);
  assert.ok(elements.get('uuidOut').value.split('\n').every(value => /^TRTT-[0-9A-F-]{36}$/.test(value)));
});

test('honours the 50-item batch limit and refuses generation without Web Crypto', () => {
  const secure = makeHarness();
  secure.elements.get('qtySlider').value = '50';
  secure.context.forgeIds();
  assert.equal(secure.elements.get('uuidOut').value.split('\n').length, 50);

  const insecure = makeHarness({ secure: false });
  assert.match(insecure.elements.get('uuidOut').value, /requires a modern browser over HTTPS or localhost/i);
});

test('downloads a text batch and revokes its temporary object URL', () => {
  const { context, created, revoked } = makeHarness();
  context.downloadIds();
  assert.equal(created.length, 1);
  assert.equal(created[0].download, 'trtt-uuids.txt');
  assert.deepEqual(revoked, ['blob:uuid-forge-test']);
});
