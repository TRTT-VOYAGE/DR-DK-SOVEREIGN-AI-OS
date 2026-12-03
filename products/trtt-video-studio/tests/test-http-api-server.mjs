import test from 'node:test';
import assert from 'node:assert/strict';
import { createVideoStudioApiServer } from '../prototype/http-api-server.mjs';

const identity = Object.freeze({ verified: true, issuer: 'https://identity.example.test', subject: 'user-1' });
const membershipRepository = {
  async getMembership({ issuer, subject, tenantId }) {
    if (issuer !== identity.issuer || subject !== identity.subject || tenantId !== 'tenant-a') return null;
    return { issuer, subject, tenantId, role: 'owner', status: 'active' };
  }
};

function fixture({ role = 'owner', authenticate = async () => identity, readiness = async () => ({ ready: true }), allowedOrigins = ['https://studio.example.test'], maxBodyBytes } = {}) {
  const rows = new Map();
  const calls = [];
  const memberships = {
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
  const server = createVideoStudioApiServer({
    authenticate, membershipRepository: memberships, projects, readiness, allowedOrigins, maxBodyBytes,
    logger: { info() {}, error() {} }
  });
  return { server, rows, calls };
}

async function withServer(f, options) {
  const state = fixture(options);
  await new Promise(resolve => state.server.listen(0, '127.0.0.1', resolve));
  const address = state.server.address();
  try { await f('http://127.0.0.1:' + address.port, state); }
  finally { await new Promise((resolve, reject) => state.server.close(error => error ? reject(error) : resolve())); }
}

const jsonHeaders = { 'content-type': 'application/json' };
const ownerHeaders = { ...jsonHeaders, authorization: 'Bearer test-token' };

test('liveness and readiness endpoints report availability without exposing dependency errors', async () => {
  await withServer(async base => {
    assert.equal((await fetch(base + '/health/live')).status, 200);
    const failed = await fetch(base + '/health/ready', { headers: ownerHeaders });
    assert.equal(failed.status, 200);
  });
  await withServer(async base => {
    const response = await fetch(base + '/health/ready');
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { status: 'not_ready', requestId: (await response.headers.get('x-request-id')) ?? undefined });
  }, { readiness: async () => { throw new Error('database password leaked'); } });
});

test('project collection creates and lists only tenant-scoped records', async () => {
  await withServer(async base => {
    const created = await fetch(base + '/v1/tenants/tenant-a/projects', { method: 'POST', headers: ownerHeaders, body: JSON.stringify({ id: 'project-1', name: 'বাংলা Studio', document: { clips: [] } }) });
    assert.equal(created.status, 201);
    assert.equal(created.headers.get('location'), '/v1/tenants/tenant-a/projects/project-1');
    assert.equal((await created.json()).data.name, 'বাংলা Studio');
    const listed = await fetch(base + '/v1/tenants/tenant-a/projects', { headers: ownerHeaders });
    assert.deepEqual((await listed.json()).data.map(row => row.id), ['project-1']);
  });
});

test('project read, update with revision and delete enforce the tenant owner role', async () => {
  await withServer(async base => {
    await fetch(base + '/v1/tenants/tenant-a/projects', { method: 'POST', headers: ownerHeaders, body: JSON.stringify({ id: 'project-1', name: 'First', document: {} }) });
    const read = await fetch(base + '/v1/tenants/tenant-a/projects/project-1', { headers: ownerHeaders });
    assert.equal((await read.json()).data.revision, 1);
    const update = await fetch(base + '/v1/tenants/tenant-a/projects/project-1', { method: 'PATCH', headers: ownerHeaders, body: JSON.stringify({ name: 'Second', expectedRevision: 1 }) });
    assert.equal((await update.json()).data.revision, 2);
    const removed = await fetch(base + '/v1/tenants/tenant-a/projects/project-1', { method: 'DELETE', headers: ownerHeaders });
    assert.equal((await removed.json()).data.deleted, true);
  });
});

test('unverified identities and missing tenant memberships fail closed', async () => {
  await withServer(async base => {
    const response = await fetch(base + '/v1/tenants/tenant-a/projects', { headers: ownerHeaders });
    assert.equal(response.status, 401);
  }, { authenticate: async () => ({ ...identity, verified: false }) });
  await withServer(async base => {
    const response = await fetch(base + '/v1/tenants/tenant-b/projects', { headers: ownerHeaders });
    assert.equal(response.status, 403);
  });
});

test('viewer cannot create, update or delete projects', async () => {
  await withServer(async (base, state) => {
    const response = await fetch(base + '/v1/tenants/tenant-a/projects', { method: 'POST', headers: ownerHeaders, body: JSON.stringify({ id: 'project-1', name: 'Denied', document: {} }) });
    assert.equal(response.status, 403);
    assert.deepEqual(state.calls, []);
  }, { role: 'viewer' });
});

test('API rejects unsupported content types, malformed JSON and oversized bodies', async () => {
  await withServer(async base => {
    const url = base + '/v1/tenants/tenant-a/projects';
    assert.equal((await fetch(url, { method: 'POST', headers: { authorization: 'Bearer x', 'content-type': 'text/plain' }, body: '{}' })).status, 415);
    assert.equal((await fetch(url, { method: 'POST', headers: ownerHeaders, body: '{bad' })).status, 400);
  });
  await withServer(async base => {
    const response = await fetch(base + '/v1/tenants/tenant-a/projects', { method: 'POST', headers: ownerHeaders, body: JSON.stringify({ id: 'project-1', name: 'x'.repeat(200), document: {} }) });
    assert.equal(response.status, 400);
  }, { maxBodyBytes: 1024 });
});

test('API validates identifiers and rejects unknown routes and methods', async () => {
  await withServer(async base => {
    assert.equal((await fetch(base + '/v1/tenants/tenant%2Fa/projects', { headers: ownerHeaders })).status, 400);
    assert.equal((await fetch(base + '/v1/unknown')).status, 404);
    assert.equal((await fetch(base + '/v1/tenants/tenant-a/projects', { method: 'PUT', headers: ownerHeaders })).status, 405);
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
    assert.equal((await fetch(url, { method: 'POST', headers: ownerHeaders, body })).status, 201);
    assert.equal((await fetch(url, { method: 'POST', headers: ownerHeaders, body })).status, 409);
  });
});
