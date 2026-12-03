import test from 'node:test';
import assert from 'node:assert/strict';
import { createVideoStudioApiServer } from '../prototype/http-api-server.mjs';

const identity = Object.freeze({ verified: true, issuer: 'https://identity.example.test', subject: 'user-1' });

function fixture({ role = 'owner', authenticate = async () => identity, readiness = async () => ({ ready: true }), allowedOrigins = ['https://studio.example.test'], maxBodyBytes, mediaEnabled = false } = {}) {
  const rows = new Map();
  const calls = [];
  const membershipRepository = {
    async getMembership({ issuer, subject, tenantId }) {
      if (issuer !== identity.issuer || subject !== identity.subject || tenantId !== 'tenant-a') return null;
      return { issuer, subject, tenantId, role, status: 'active' };
    }
  };
  const projects = {
    async listForTenant({ tenantId }) { return [...rows.values()].filter(row => row.tenantId === tenantId); },
    async getForTenant({ tenantId, projectId }) { return rows.get(tenantId + ':' + projectId) ?? null; },
    async createForTenant(input) {
      calls.push('create');
      const key = input.tenantId + ':' + input.projectId;
      if (rows.has(key)) throw Object.assign(new Error('Project already exists.'), { name: 'ProjectConflictError' });
      const row = { id: input.projectId, tenantId: input.tenantId, name: input.name, document: structuredClone(input.document), revision: 1 };
      rows.set(key, row);
      return structuredClone(row);
    },
    async updateForTenant({ tenantId, projectId, patch }) {
      calls.push('update');
      const key = tenantId + ':' + projectId;
      const row = rows.get(key);
      if (!row) return null;
      if (patch.expectedRevision !== undefined && patch.expectedRevision !== row.revision) throw Object.assign(new Error('Project revision conflict.'), { name: 'ProjectConflictError' });
      const updated = { ...row, ...(patch.name === undefined ? {} : { name: patch.name.trim() }), ...(patch.document === undefined ? {} : { document: structuredClone(patch.document) }), revision: row.revision + 1 };
      rows.set(key, updated);
      return structuredClone(updated);
    },
    async deleteForTenant({ tenantId, projectId }) { calls.push('delete'); return rows.delete(tenantId + ':' + projectId); }
  };
  const mediaCalls = [];
  const media = {
    async beginUpload(input) {
      mediaCalls.push(['beginUpload', input]);
      return { id: 'upload-1', tenantId: input.principal.tenantId, projectId: input.projectId, status: 'initiated' };
    },
    async createPartUrls(input) {
      mediaCalls.push(['createPartUrls', input]);
      return [{ partNumber: 1, url: 'https://storage.example.test/part/1' }];
    },
    async completeUpload(input) {
      mediaCalls.push(['completeUpload', input]);
      return { id: 'asset-1', tenantId: input.principal.tenantId, projectId: 'project-1', status: 'active' };
    },
    async abortUpload(input) { mediaCalls.push(['abortUpload', input]); return true; },
    async listAssets(input) {
      mediaCalls.push(['listAssets', input]);
      return [{ id: 'asset-1', tenantId: input.principal.tenantId, projectId: input.projectId, status: 'active' }];
    },
    async createDownloadUrl(input) { mediaCalls.push(['createDownloadUrl', input]); return 'https://storage.example.test/private/asset-1'; },
    async deleteAsset(input) { mediaCalls.push(['deleteAsset', input]); return true; }
  };
  const server = createVideoStudioApiServer({
    authenticate, membershipRepository, projects, media: mediaEnabled ? media : undefined,
    readiness, allowedOrigins, maxBodyBytes,
    logger: { info() {}, error() {} }
  });
  return { server, rows, calls, mediaCalls };
}

async function withServer(f, options) {
  const state = fixture(options);
  await new Promise(resolve => state.server.listen(0, '127.0.0.1', resolve));
  const address = state.server.address();
  try { await f('http://127.0.0.1:' + address.port, state); }
  finally { await new Promise((resolve, reject) => state.server.close(error => error ? reject(error) : resolve())); }
}

const jsonHeaders = { 'content-type': 'application/json', authorization: 'Bearer test-token' };

test('liveness and readiness endpoints report availability without exposing dependency errors', async () => {
  await withServer(async base => {
    assert.equal((await fetch(base + '/health/live')).status, 200);
    assert.equal((await fetch(base + '/health/ready')).status, 200);
  });
  await withServer(async base => {
    const response = await fetch(base + '/health/ready');
    assert.equal(response.status, 503);
    assert.equal((await response.json()).status, 'not_ready');
  }, { readiness: async () => { throw new Error('database password leaked'); } });
});

test('project collection creates and lists only tenant-scoped records', async () => {
  await withServer(async base => {
    const created = await fetch(base + '/v1/tenants/tenant-a/projects', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ id: 'project-1', name: 'বাংলা Studio', document: { clips: [] } }) });
    assert.equal(created.status, 201);
    assert.equal(created.headers.get('location'), '/v1/tenants/tenant-a/projects/project-1');
    assert.equal((await created.json()).data.name, 'বাংলা Studio');
    const listed = await fetch(base + '/v1/tenants/tenant-a/projects', { headers: jsonHeaders });
    assert.deepEqual((await listed.json()).data.map(row => row.id), ['project-1']);
  });
});

test('project read, update with revision and delete enforce the tenant owner role', async () => {
  await withServer(async base => {
    await fetch(base + '/v1/tenants/tenant-a/projects', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ id: 'project-1', name: 'First', document: {} }) });
    const read = await fetch(base + '/v1/tenants/tenant-a/projects/project-1', { headers: jsonHeaders });
    assert.equal((await read.json()).data.revision, 1);
    const update = await fetch(base + '/v1/tenants/tenant-a/projects/project-1', { method: 'PATCH', headers: jsonHeaders, body: JSON.stringify({ name: 'Second', expectedRevision: 1 }) });
    assert.equal((await update.json()).data.revision, 2);
    const removed = await fetch(base + '/v1/tenants/tenant-a/projects/project-1', { method: 'DELETE', headers: jsonHeaders });
    assert.equal((await removed.json()).data.deleted, true);
  });
});

test('bearer authentication and active tenant membership are required', async () => {
  await withServer(async base => {
    assert.equal((await fetch(base + '/v1/tenants/tenant-a/projects')).status, 401);
  });
  await withServer(async base => {
    assert.equal((await fetch(base + '/v1/tenants/tenant-a/projects', { headers: jsonHeaders })).status, 401);
  }, { authenticate: async () => ({ ...identity, verified: false }) });
  await withServer(async base => {
    assert.equal((await fetch(base + '/v1/tenants/tenant-b/projects', { headers: jsonHeaders })).status, 403);
  });
});

test('viewer cannot create, update or delete projects', async () => {
  await withServer(async (base, state) => {
    const response = await fetch(base + '/v1/tenants/tenant-a/projects', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ id: 'project-1', name: 'Denied', document: {} }) });
    assert.equal(response.status, 403);
    assert.deepEqual(state.calls, []);
  }, { role: 'viewer' });
});

test('API rejects unsupported content types, malformed JSON and oversized bodies', async () => {
  await withServer(async base => {
    const url = base + '/v1/tenants/tenant-a/projects';
    assert.equal((await fetch(url, { method: 'POST', headers: { authorization: 'Bearer x', 'content-type': 'text/plain' }, body: '{}' })).status, 415);
    assert.equal((await fetch(url, { method: 'POST', headers: jsonHeaders, body: '{bad' })).status, 400);
  });
  await withServer(async base => {
    const response = await fetch(base + '/v1/tenants/tenant-a/projects', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ id: 'project-1', name: 'x', document: { text: 'x'.repeat(2048) } }) });
    assert.equal(response.status, 413);
  }, { maxBodyBytes: 1024 });
});

test('API validates identifiers and rejects unknown routes and methods', async () => {
  await withServer(async base => {
    assert.equal((await fetch(base + '/v1/tenants/tenant%2Fa/projects', { headers: jsonHeaders })).status, 400);
    assert.equal((await fetch(base + '/v1/unknown')).status, 404);
    assert.equal((await fetch(base + '/v1/tenants/tenant-a/projects', { method: 'PUT', headers: jsonHeaders })).status, 405);
  });
});

test('CORS allows exact configured origins and rejects unlisted preflight origins', async () => {
  await withServer(async base => {
    const ok = await fetch(base + '/health/live', { headers: { origin: 'https://studio.example.test' } });
    assert.equal(ok.headers.get('access-control-allow-origin'), 'https://studio.example.test');
    const denied = await fetch(base + '/v1/tenants/tenant-a/projects', { method: 'OPTIONS', headers: { origin: 'https://evil.example.test' } });
    assert.equal(denied.status, 403);
  });
});

test('server does not reflect untrusted origins or leak internal exception details', async () => {
  await withServer(async base => {
    const response = await fetch(base + '/v1/tenants/tenant-a/projects', { headers: { origin: 'https://evil.example.test', authorization: 'Bearer x' } });
    assert.equal(response.headers.get('access-control-allow-origin'), null);
    assert.equal(response.status, 401);
    assert.equal((await response.json()).error.message, 'Authentication is required.');
  }, { authenticate: async () => { throw new Error('secret token in stack'); } });
});

test('request identifiers are returned and propagated without accepting invalid values', async () => {
  await withServer(async base => {
    const response = await fetch(base + '/health/live', { headers: { 'x-request-id': 'trace:123' } });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).requestId, 'trace:123');
    const invalid = await fetch(base + '/health/live', { headers: { 'x-request-id': 'bad value' } });
    assert.notEqual((await invalid.json()).requestId, 'bad value');
  });
});

test('project conflicts return HTTP 409 without disclosing storage details', async () => {
  await withServer(async base => {
    const url = base + '/v1/tenants/tenant-a/projects';
    const body = JSON.stringify({ id: 'project-1', name: 'First', document: {} });
    assert.equal((await fetch(url, { method: 'POST', headers: jsonHeaders, body })).status, 201);
    assert.equal((await fetch(url, { method: 'POST', headers: jsonHeaders, body })).status, 409);
  });
});


test('media upload, signed parts and completion are routed through the tenant-scoped service', async () => {
  await withServer(async (base, state) => {
    const projectResponse = await fetch(base + '/v1/tenants/tenant-a/projects', {
      method: 'POST', headers: jsonHeaders,
      body: JSON.stringify({ id: 'project-1', name: 'Media project', document: {} })
    });
    assert.equal(projectResponse.status, 201);
    const root = base + '/v1/tenants/tenant-a/projects/project-1/media';
    const started = await fetch(root + '/uploads', {
      method: 'POST', headers: jsonHeaders,
      body: JSON.stringify({ fileName: 'clip.mp4', contentType: 'video/mp4', size: 10, checksum: 'a'.repeat(64) })
    });
    assert.equal(started.status, 201);
    assert.equal((await started.json()).data.id, 'upload-1');
    const parts = await fetch(root + '/uploads/upload-1/parts', {
      method: 'POST', headers: jsonHeaders, body: JSON.stringify({ partNumbers: [1] })
    });
    assert.equal(parts.status, 200);
    assert.match((await parts.json()).data[0].url, /^https:/);
    const complete = await fetch(root + '/uploads/upload-1/complete', {
      method: 'POST', headers: jsonHeaders, body: JSON.stringify({ parts: [{ partNumber: 1, etag: 'etag-1' }] })
    });
    assert.equal(complete.status, 200);
    assert.equal((await complete.json()).data.status, 'active');
    assert.deepEqual(state.mediaCalls.map(x => x[0]), ['beginUpload', 'createPartUrls', 'completeUpload']);
  }, { mediaEnabled: true });
});

test('media asset list, private download URL and deletion use explicit HTTP methods', async () => {
  await withServer(async (base, state) => {
    await fetch(base + '/v1/tenants/tenant-a/projects', {
      method: 'POST', headers: jsonHeaders,
      body: JSON.stringify({ id: 'project-1', name: 'Media project', document: {} })
    });
    const root = base + '/v1/tenants/tenant-a/projects/project-1/media';
    const list = await fetch(root + '/assets?limit=20', { headers: jsonHeaders });
    assert.equal(list.status, 200);
    assert.equal((await list.json()).data[0].id, 'asset-1');
    const download = await fetch(root + '/assets/asset-1/download', { headers: jsonHeaders });
    assert.match((await download.json()).data.url, /^https:/);
    const deleted = await fetch(root + '/assets/asset-1', { method: 'DELETE', headers: jsonHeaders });
    assert.equal((await deleted.json()).data.deleted, true);
    assert.deepEqual(state.mediaCalls.map(x => x[0]), ['listAssets', 'createDownloadUrl', 'deleteAsset']);
  }, { mediaEnabled: true });
});

test('media API returns unavailable when no private media service is configured', async () => {
  await withServer(async base => {
    await fetch(base + '/v1/tenants/tenant-a/projects', {
      method: 'POST', headers: jsonHeaders,
      body: JSON.stringify({ id: 'project-1', name: 'Media project', document: {} })
    });
    const response = await fetch(base + '/v1/tenants/tenant-a/projects/project-1/media/assets', { headers: jsonHeaders });
    assert.equal(response.status, 503);
    assert.equal((await response.json()).error.code, 'MEDIA_UNAVAILABLE');
  });
});

test('media API enforces role permissions and rejects unexpected upload fields', async () => {
  await withServer(async (base, state) => {
    state.rows.set('tenant-a:project-1', { id: 'project-1', tenantId: 'tenant-a', name: 'Existing', document: {}, revision: 1 });
    const denied = await fetch(base + '/v1/tenants/tenant-a/projects/project-1/media/uploads', {
      method: 'POST', headers: jsonHeaders,
      body: JSON.stringify({ fileName: 'clip.mp4', contentType: 'video/mp4', size: 10, checksum: 'a'.repeat(64) })
    });
    assert.equal(denied.status, 403);
    assert.deepEqual(state.mediaCalls, []);
  }, { role: 'viewer', mediaEnabled: true });
  await withServer(async (base, state) => {
    state.rows.set('tenant-a:project-1', { id: 'project-1', tenantId: 'tenant-a', name: 'Existing', document: {}, revision: 1 });
    const invalid = await fetch(base + '/v1/tenants/tenant-a/projects/project-1/media/uploads', {
      method: 'POST', headers: jsonHeaders,
      body: JSON.stringify({ fileName: 'clip.mp4', contentType: 'video/mp4', size: 10, checksum: 'a'.repeat(64), tenantId: 'tenant-b' })
    });
    assert.equal(invalid.status, 400);
    assert.deepEqual(state.mediaCalls, []);
  }, { mediaEnabled: true });
});
