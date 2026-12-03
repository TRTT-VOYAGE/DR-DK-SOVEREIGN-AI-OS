/** Provider-neutral object storage and leased render-job contracts. No cloud calls or credentials. */
export const STORAGE_LIMITS = Object.freeze({ key: 512, bytes: 2147483648 });
export const JOB_STATES = Object.freeze(['queued', 'running', 'succeeded', 'failed', 'cancelled']);
const clone = value => structuredClone(value);
const str = (value, max) => {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new TypeError('Invalid ' + max + '-character field.');
  return value.trim();
};
const safeKey = value => {
  const key = str(value, STORAGE_LIMITS.key);
  if (key.startsWith('/') || key.includes('\\') || key.split('/').some(part => !part || part === '.' || part === '..')) throw new TypeError('Unsafe object key.');
  return key;
};

export function validateStorageObject(value) {
  if (!value || typeof value !== 'object') throw new TypeError('Object metadata required.');
  const key = safeKey(value.key);
  const contentType = str(value.contentType, 160);
  const size = Number(value.size);
  const checksum = str(value.checksum, 128).toLowerCase().replace(/^sha256:/, '');
  if (!/^[\w.+-]+\/[\w.+-]+$/.test(contentType)) throw new TypeError('Invalid content type.');
  if (!Number.isSafeInteger(size) || size < 1 || size > STORAGE_LIMITS.bytes) throw new RangeError('Invalid object size.');
  if (!/^[a-f\d]{64}$/.test(checksum)) throw new TypeError('SHA-256 checksum required.');
  return Object.freeze({ key, contentType, size, checksum });
}

export function createObjectStorage({ adapter } = {}) {
  if (!adapter || !['put', 'get', 'delete', 'createDownloadUrl'].every(name => typeof adapter[name] === 'function')) throw new TypeError('Incomplete storage adapter.');
  return Object.freeze({
    async put(metadata, body) {
      const object = validateStorageObject(metadata);
      if (!(body instanceof Uint8Array) || body.byteLength !== object.size) throw new TypeError('Body size mismatch.');
      const result = await adapter.put(object, body);
      if (result?.size !== object.size || result?.checksum !== object.checksum) throw new Error('Storage integrity check failed.');
      return object;
    },
    async get(key) {
      const result = await adapter.get(safeKey(key));
      if (!result) return null;
      if (!(result.body instanceof Uint8Array) || result.body.byteLength !== result.size) throw new Error('Stored object size mismatch.');
      return result;
    },
    async delete(key) { return adapter.delete(safeKey(key)); },
    async createDownloadUrl(key, { expiresInSeconds = 300 } = {}) {
      const safe = safeKey(key);
      if (!Number.isInteger(expiresInSeconds) || expiresInSeconds < 30 || expiresInSeconds > 900) throw new RangeError('URL expiry must be 30–900 seconds.');
      const url = await adapter.createDownloadUrl(safe, expiresInSeconds);
      if (typeof url !== 'string' || !url.startsWith('https://')) throw new Error('HTTPS download URL required.');
      return url;
    }
  });
}

export const JOB_LIMITS = Object.freeze({ attempts: 5, leaseMs: 120000, error: 1000 });
const terminal = new Set(['succeeded', 'failed', 'cancelled']);

/**
 * In-memory reference repository.
 * Production adapters must implement createIfAbsent as one atomic database transaction
 * with a unique constraint on (projectId, idempotencyKey), plus putIfVersion CAS.
 */
export function createMemoryRenderJobRepository() {
  const rows = new Map();
  return Object.freeze({
    async get(id) { return rows.has(id) ? clone(rows.get(id)) : null; },
    async list() { return [...rows.values()].map(clone); },
    async createIfAbsent(job) {
      const existing = [...rows.values()].find(row => row.projectId === job.projectId && row.idempotencyKey === job.idempotencyKey);
      if (existing) return { created: false, job: clone(existing) };
      if (rows.has(job.id)) throw Object.assign(new Error('Render job ID already exists.'), { name: 'RenderJobConflictError' });
      rows.set(job.id, clone(job));
      return { created: true, job: clone(job) };
    },
    async putIfVersion(job, expectedVersion) {
      const old = rows.get(job.id);
      if ((old?.version ?? null) !== expectedVersion) return false;
      if (old && (old.idempotencyKey !== job.idempotencyKey || old.projectId !== job.projectId)) throw new Error('Job identity is immutable.');
      rows.set(job.id, clone(job));
      return true;
    }
  });
}

export function createRenderJobQueue({ repository, clock = () => Date.now(), leaseMs = JOB_LIMITS.leaseMs } = {}) {
  if (!repository || !['get', 'list', 'createIfAbsent', 'putIfVersion'].every(name => typeof repository[name] === 'function')) throw new TypeError('Invalid job repository.');
  if (!Number.isInteger(leaseMs) || leaseMs < 1000 || leaseMs > 3600000) throw new RangeError('Invalid lease.');
  const now = () => new Date(clock()).toISOString();

  async function write(job, version) {
    const next = { ...job, version: (version ?? 0) + 1, updatedAt: now() };
    if (!await repository.putIfVersion(next, version)) throw Object.assign(new Error('Concurrent job update.'), { name: 'RenderJobConflictError' });
    return clone(next);
  }

  return Object.freeze({
    async enqueue(value) {
      const id = str(value?.id, 128);
      const projectId = str(value?.projectId, 128);
      const idempotencyKey = str(value?.idempotencyKey, 200);
      const stamp = now();
      const job = {
        id, projectId, idempotencyKey, status: 'queued', progress: 0, attempts: 0,
        payload: clone(value.payload ?? {}), createdAt: stamp, updatedAt: stamp,
        availableAt: stamp, leaseUntil: null, workerId: null, error: null, version: 1
      };
      const result = await repository.createIfAbsent(job);
      if (!result || typeof result.created !== 'boolean' || !result.job) throw new TypeError('Repository returned an invalid createIfAbsent result.');
      return clone(result.job);
    },
    async get(id) {
      const job = await repository.get(str(id, 128));
      return job ? clone(job) : null;
    },
    async claim(workerId) {
      const worker = str(workerId, 128);
      const timestamp = clock();
      const jobs = (await repository.list())
        .filter(job => (job.status === 'queued' || (job.status === 'running' && Date.parse(job.leaseUntil) <= timestamp))
          && Date.parse(job.availableAt) <= timestamp && job.attempts < JOB_LIMITS.attempts)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      for (const job of jobs) {
        try {
          return await write({ ...job, status: 'running', attempts: job.attempts + 1, workerId: worker,
            leaseUntil: new Date(timestamp + leaseMs).toISOString(), error: null }, job.version);
        } catch (error) {
          if (error.name !== 'RenderJobConflictError') throw error;
        }
      }
      return null;
    },
    async heartbeat(id, workerId, progress) {
      const job = await repository.get(str(id, 128));
      if (!job || job.status !== 'running' || job.workerId !== workerId || Date.parse(job.leaseUntil) <= clock()) throw new Error('Active worker lease required.');
      if (!Number.isInteger(progress) || progress < job.progress || progress > 99) throw new RangeError('Progress must increase monotonically to 99.');
      return write({ ...job, progress, leaseUntil: new Date(clock() + leaseMs).toISOString() }, job.version);
    },
    async complete(id, workerId, outputKey) {
      const job = await repository.get(str(id, 128));
      if (!job || job.status !== 'running' || job.workerId !== workerId || Date.parse(job.leaseUntil) <= clock()) throw new Error('Active worker lease required.');
      return write({ ...job, status: 'succeeded', progress: 100, outputKey: safeKey(outputKey), workerId: null, leaseUntil: null, error: null }, job.version);
    },
    async fail(id, workerId, error) {
      const job = await repository.get(str(id, 128));
      if (!job || job.status !== 'running' || job.workerId !== workerId || Date.parse(job.leaseUntil) <= clock()) throw new Error('Active worker lease required.');
      const retry = job.attempts < JOB_LIMITS.attempts;
      const delay = Math.min(300000, 1000 * 2 ** (job.attempts - 1));
      return write({ ...job, status: retry ? 'queued' : 'failed', availableAt: new Date(clock() + (retry ? delay : 0)).toISOString(),
        workerId: null, leaseUntil: null, error: String(error ?? 'Render failed').slice(0, JOB_LIMITS.error) }, job.version);
    },
    async cancel(id) {
      const job = await repository.get(str(id, 128));
      if (!job || terminal.has(job.status)) return job ? clone(job) : null;
      return write({ ...job, status: 'cancelled', workerId: null, leaseUntil: null }, job.version);
    },
    async recoverExpiredLeases() {
      const timestamp = clock();
      const recovered = [];
      for (const job of await repository.list()) {
        if (job.status !== 'running' || Date.parse(job.leaseUntil) > timestamp) continue;
        const exhausted = job.attempts >= JOB_LIMITS.attempts;
        recovered.push(await write({ ...job, status: exhausted ? 'failed' : 'queued', workerId: null, leaseUntil: null,
          availableAt: new Date(timestamp).toISOString(), error: 'Worker lease expired; ' + (exhausted ? 'attempt limit reached.' : 'job re-queued.') }, job.version));
      }
      return recovered;
    }
  });
}
