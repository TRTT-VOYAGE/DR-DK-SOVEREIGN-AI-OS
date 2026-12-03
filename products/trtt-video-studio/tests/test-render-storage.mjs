import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateStorageObject, createObjectStorage, createRenderJobQueue, createMemoryRenderJobRepository
} from '../prototype/render-storage.mjs';

const hash = 'a'.repeat(64);

test('storage validates safe keys, MIME, size and SHA-256', () => {
  assert.throws(() => validateStorageObject({ key: '../x', contentType: 'video/mp4', size: 1, checksum: hash }), /Unsafe/);
  assert.throws(() => validateStorageObject({ key: 't/a', contentType: 'video/mp4', size: 0, checksum: hash }), /size/);
  assert.throws(() => validateStorageObject({ key: 't/a', contentType: 'video/mp4', size: 1, checksum: 'bad' }), /SHA-256/);
  assert.equal(validateStorageObject({ key: 't/p/a.mp4', contentType: 'video/mp4', size: 1, checksum: hash }).size, 1);
});

test('storage verifies upload bytes and integrity and restricts HTTPS URL lifetime', async () => {
  const map = new Map();
  const storage = createObjectStorage({ adapter: {
    async put(metadata, body) { map.set(metadata.key, { body: new Uint8Array(body), size: body.length }); return { size: body.length, checksum: metadata.checksum }; },
    async get(key) { return map.get(key); },
    async delete(key) { return map.delete(key); },
    async createDownloadUrl(key, ttl) { return 'https://storage.test/' + key + '?ttl=' + ttl; }
  } });
  await storage.put({ key: 't/p/a.mp4', contentType: 'video/mp4', size: 2, checksum: hash }, new Uint8Array([1, 2]));
  assert.equal((await storage.get('t/p/a.mp4')).body.length, 2);
  assert.match(await storage.createDownloadUrl('t/p/a.mp4', { expiresInSeconds: 60 }), /^https:/);
  await assert.rejects(storage.createDownloadUrl('t/p/a.mp4', { expiresInSeconds: 3600 }), /expiry/);
  assert.equal(await storage.delete('t/p/a.mp4'), true);
});

test('storage fails closed on checksum mismatch and insecure URL', async () => {
  const storage = createObjectStorage({ adapter: {
    put: async () => ({ size: 1, checksum: 'b'.repeat(64) }), get: async () => null,
    delete: async () => true, createDownloadUrl: async () => 'http://bad'
  } });
  await assert.rejects(storage.put({ key: 't/a', contentType: 'video/mp4', size: 1, checksum: hash }, new Uint8Array([1])), /integrity/);
  await assert.rejects(storage.createDownloadUrl('t/a'), /HTTPS/);
});

function fixture() {
  let timestamp = Date.parse('2026-12-03T10:00:00Z');
  const repository = createMemoryRenderJobRepository();
  return { repository, queue: createRenderJobQueue({ repository, clock: () => timestamp, leaseMs: 1000 }), advance: ms => { timestamp += ms; } };
}

test('queue idempotency is atomic under concurrent enqueue and scoped to project', async () => {
  const { queue, repository } = fixture();
  const requests = await Promise.all(Array.from({ length: 20 }, (_, index) =>
    queue.enqueue({ id: 'job-' + index, projectId: 'project-a', idempotencyKey: 'same-request', payload: { index } })));
  assert.equal(new Set(requests.map(job => job.id)).size, 1);
  assert.equal((await repository.list()).length, 1);
  const otherProject = await queue.enqueue({ id: 'other-project-job', projectId: 'project-b', idempotencyKey: 'same-request' });
  assert.equal(otherProject.id, 'other-project-job');
  assert.equal((await repository.list()).length, 2);
});

test('queue grants one active worker lease and rejects another worker', async () => {
  const { queue } = fixture();
  await queue.enqueue({ id: 'j1', projectId: 'p1', idempotencyKey: 'req1' });
  assert.equal((await queue.claim('w1')).status, 'running');
  assert.equal(await queue.claim('w2'), null);
  await assert.rejects(queue.heartbeat('j1', 'w2', 10), /lease/);
});

test('progress is monotonic and successful output completes job', async () => {
  const { queue } = fixture();
  await queue.enqueue({ id: 'j', projectId: 'p', idempotencyKey: 'k' });
  await queue.claim('w');
  assert.equal((await queue.heartbeat('j', 'w', 50)).progress, 50);
  await assert.rejects(queue.heartbeat('j', 'w', 40), /monotonically/);
  const done = await queue.complete('j', 'w', 't/p/out.mp4');
  assert.equal(done.status, 'succeeded');
  assert.equal(done.progress, 100);
  assert.equal((await queue.cancel('j')).status, 'succeeded');
});

test('failures retry with backoff then become terminal', async () => {
  const { queue, advance } = fixture();
  await queue.enqueue({ id: 'j', projectId: 'p', idempotencyKey: 'k' });
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    assert.equal((await queue.claim('w')).attempts, attempt);
    const job = await queue.fail('j', 'w', 'encoder error');
    assert.equal(job.status, attempt < 5 ? 'queued' : 'failed');
    advance(300000);
  }
});

test('expired leases recover and cancelled jobs cannot be claimed', async () => {
  const { queue, advance } = fixture();
  await queue.enqueue({ id: 'j', projectId: 'p', idempotencyKey: 'k' });
  await queue.claim('w');
  advance(2000);
  assert.equal((await queue.recoverExpiredLeases())[0].status, 'queued');
  await queue.cancel('j');
  assert.equal(await queue.claim('w2'), null);
});

test('queue validates project identity and repository atomic-create contract', async () => {
  const repository = createMemoryRenderJobRepository();
  const queue = createRenderJobQueue({ repository });
  await assert.rejects(queue.enqueue({ id: 'j', projectId: '', idempotencyKey: 'k' }), /Invalid/);
  assert.throws(() => createRenderJobQueue({ repository: { get: async () => null, list: async () => [], putIfVersion: async () => true } }), /Invalid job repository/);
});
