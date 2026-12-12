/**
 * Versioned local project repository. IndexedDB is a browser-local persistence
 * adapter, not the eventual multi-tenant SaaS database.
 */
export const PROJECT_SCHEMA_VERSION = 1;
export const PROJECT_LIMITS = Object.freeze({ id: 128, name: 160, bytes: 25 * 1024 * 1024 });
const copy = value => JSON.parse(JSON.stringify(value));
const text = (value, label, max) => {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new TypeError(label + ' is invalid.');
  return value.trim();
};
export function normalizeProject(value, now = new Date().toISOString()) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('Project record required.');
  const revision = Number(value.revision ?? 0);
  if (!Number.isSafeInteger(revision) || revision < 0) throw new RangeError('Invalid project revision.');
  const record = {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    id: text(value.id, 'Project id', PROJECT_LIMITS.id),
    name: text(value.name ?? 'Untitled project', 'Project name', PROJECT_LIMITS.name),
    revision,
    createdAt: new Date(value.createdAt ?? now).toISOString(),
    updatedAt: new Date(value.updatedAt ?? now).toISOString(),
    document: copy(value.document)
  };
  if (!record.document || typeof record.document !== 'object' || Array.isArray(record.document)) throw new TypeError('Project document must be an object.');
  if (new TextEncoder().encode(JSON.stringify(record)).byteLength > PROJECT_LIMITS.bytes) throw new RangeError('Project exceeds the 25 MiB persistence limit.');
  return record;
}
export function migrateProject(value, now) {
  if (value?.schemaVersion === PROJECT_SCHEMA_VERSION) return normalizeProject(value, now);
  if (value && (value.schemaVersion == null || value.schemaVersion === 0)) {
    return normalizeProject({ id: value.id, name: value.name ?? 'Imported project', document: value.document ?? value.project ?? {}, revision: 0 }, now);
  }
  throw new RangeError('Unsupported project schema version.');
}
export function createProjectRepository({ storage, clock = () => new Date().toISOString() } = {}) {
  if (!storage || !['get','putIfRevision','list','delete'].every(k => typeof storage[k] === 'function')) throw new TypeError('Invalid project storage adapter.');
  return Object.freeze({
    async save(input, { expectedRevision } = {}) {
      const current = await storage.get(text(input?.id, 'Project id', PROJECT_LIMITS.id));
      const actual = current?.revision ?? null;
      if (expectedRevision !== undefined && expectedRevision !== actual) throw Object.assign(new Error('Project revision conflict.'), { name: 'ProjectConflictError', actualRevision: actual });
      const now = clock();
      const record = normalizeProject({ ...input, revision: (actual ?? 0) + 1, createdAt: current?.createdAt ?? input.createdAt ?? now, updatedAt: now }, now);
      if (!await storage.putIfRevision(record, actual)) throw Object.assign(new Error('Concurrent project update detected.'), { name: 'ProjectConflictError' });
      return copy(record);
    },
    async load(id) { const item = await storage.get(text(id, 'Project id', PROJECT_LIMITS.id)); return item ? migrateProject(item, clock()) : null; },
    async list() {
      const items = await storage.list();
      if (!Array.isArray(items)) throw new TypeError('Storage list must return an array.');
      return items.map(item => migrateProject(item, clock())).sort((a,b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async remove(id, { expectedRevision } = {}) {
      const item = await storage.get(text(id, 'Project id', PROJECT_LIMITS.id));
      if (!item) return false;
      if (expectedRevision !== undefined && expectedRevision !== item.revision) throw Object.assign(new Error('Project revision conflict.'), { name: 'ProjectConflictError' });
      return storage.delete(id, item.revision);
    }
  });
}
export function createIndexedDbProjectStorage({ indexedDB = globalThis.indexedDB, databaseName = 'trtt-video-studio' } = {}) {
  if (!indexedDB?.open) throw new Error('IndexedDB is unavailable.');
  let dbPromise;
  const db = () => dbPromise ??= new Promise((resolve,reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains('projects')) {
        const store = database.createObjectStore('projects', { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt');
      }
    };
    request.onsuccess = () => { request.result.onversionchange = () => request.result.close(); resolve(request.result); };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('IndexedDB upgrade is blocked.'));
  }).catch(error => { dbPromise = null; throw error; });
  const request = req => new Promise((resolve,reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
  const finish = tx => new Promise((resolve,reject) => { tx.oncomplete = resolve; tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed.')); });
  return Object.freeze({
    async get(id) { const database = await db(), tx = database.transaction('projects','readonly'); const result = await request(tx.objectStore('projects').get(id)); await finish(tx); return result ?? null; },
    async list() { const database = await db(), tx = database.transaction('projects','readonly'); const result = await request(tx.objectStore('projects').getAll()); await finish(tx); return result; },
    async putIfRevision(record, expected) {
      const database = await db(), tx = database.transaction('projects','readwrite'), store = tx.objectStore('projects');
      const current = store.get(record.id);
      current.onsuccess = () => { if ((current.result?.revision ?? null) !== expected) tx.abort(); else store.put(record); };
      try { await finish(tx); return true; } catch (error) { if (error?.name === 'AbortError') return false; throw error; }
    },
    async delete(id, expected) {
      const database = await db(), tx = database.transaction('projects','readwrite'), store = tx.objectStore('projects');
      const current = store.get(id);
      current.onsuccess = () => { if (!current.result || current.result.revision !== expected) tx.abort(); else store.delete(id); };
      try { await finish(tx); return true; } catch (error) { if (error?.name === 'AbortError') return false; throw error; }
    }
  });
}
