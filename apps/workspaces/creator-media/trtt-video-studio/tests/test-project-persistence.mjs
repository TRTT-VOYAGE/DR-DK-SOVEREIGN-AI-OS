import test from 'node:test';
import assert from 'node:assert/strict';
import { PROJECT_SCHEMA_VERSION, normalizeProject, migrateProject, createProjectRepository, createIndexedDbProjectStorage } from '../prototype/project-persistence.mjs';
function memoryStorage() {
  const rows = new Map();
  return {
    async get(id) { return rows.has(id) ? structuredClone(rows.get(id)) : null; },
    async list() { return [...rows.values()].map(row => structuredClone(row)); },
    async putIfRevision(row, expected) { if ((rows.get(row.id)?.revision ?? null) !== expected) return false; rows.set(row.id, structuredClone(row)); return true; },
    async delete(id, expected) { if (rows.get(id)?.revision !== expected) return false; return rows.delete(id); }
  };
}
test('project envelope is versioned, bounded and defensively copied', () => {
  const input = { id:'p1', name:'বাংলা', document:{ clips:[] } };
  const row = normalizeProject(input, '2026-12-03T00:00:00Z');
  assert.equal(row.schemaVersion, PROJECT_SCHEMA_VERSION);
  row.document.clips.push(1);
  assert.deepEqual(input.document.clips, []);
  assert.throws(() => normalizeProject({ id:'', document:{} }), /Project id/i);
  assert.throws(() => normalizeProject({ id:'large', document:{ payload:'x'.repeat(26*1024*1024) } }), /25 MiB/i);
});
test('legacy project envelopes migrate and future versions fail closed', () => {
  assert.deepEqual(migrateProject({ id:'old', project:{ clips:[] } }, '2026-12-03T00:00:00Z').document, { clips:[] });
  assert.throws(() => migrateProject({ id:'future', schemaVersion:99, document:{} }), /Unsupported project schema/i);
});
test('repository saves, loads, lists, deletes and rejects stale revisions', async () => {
  let n=0;
  const repo=createProjectRepository({ storage:memoryStorage(), clock:()=>new Date(Date.UTC(2026,11,3,0,0,n++)).toISOString() });
  const one=await repo.save({ id:'p', name:'First', document:{ clips:[] } });
  assert.equal(one.revision,1);
  const two=await repo.save({ id:'p', name:'Second', document:{ clips:[1] } }, { expectedRevision:1 });
  assert.equal(two.revision,2);
  assert.equal((await repo.load('p')).name,'Second');
  assert.equal((await repo.list())[0].id,'p');
  await assert.rejects(repo.save({ id:'p', document:{} }, { expectedRevision:1 }), { name:'ProjectConflictError' });
  assert.equal(await repo.remove('p',{ expectedRevision:2 }),true);
  assert.equal(await repo.load('p'),null);
});
test('repository catches compare-and-swap race after initial read', async () => {
  const storage=memoryStorage();
  const repo=createProjectRepository({ storage });
  const original=storage.putIfRevision.bind(storage);
  storage.putIfRevision=async (record,expected)=>{ await original({ ...record, revision:99 }, expected); return false; };
  await assert.rejects(repo.save({ id:'race', document:{} }), { name:'ProjectConflictError' });
});
test('IndexedDB adapter rejects unavailable browser storage explicitly', () => {
  assert.throws(()=>createIndexedDbProjectStorage({ indexedDB:null }), /IndexedDB is unavailable/i);
});
