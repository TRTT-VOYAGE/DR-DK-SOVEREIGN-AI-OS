import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostgresProjectService } from '../prototype/postgres-project-service.mjs';

const timestamp = '2026-12-03T20:00:00.000Z';
const row = (overrides = {}) => ({
  tenant_id: 'tenant-a', id: 'project-1', name: 'Studio', revision: '1',
  document: { clips: [] }, created_at: timestamp, updated_at: timestamp, ...overrides
});

function fakePool({ resultFor = async () => ({ rows: [] }), failAt = null } = {}) {
  const calls = [];
  let released = 0;
  const pool = {
    async connect() {
      return {
        async query(sql, values = []) {
          calls.push({ sql, values });
          if (failAt && sql.startsWith(failAt)) throw Object.assign(new Error('database internal detail'), { code: failAt === 'INSERT' ? '23505' : 'XX000' });
          return resultFor(sql, values);
        },
        release() { released += 1; }
      };
    }
  };
  return { pool, calls, released: () => released };
}

test('PostgreSQL project service requires an injected connection pool', () => {
  assert.throws(() => createPostgresProjectService(), /connection pool/i);
  assert.throws(() => createPostgresProjectService({ pool: {} }), /connection pool/i);
});

test('project reads establish transaction-local tenant context and include explicit tenant predicates', async () => {
  const fake = fakePool({ resultFor: async sql => sql.startsWith('SELECT tenant_id') ? { rows: [row()] } : { rows: [] } });
  const service = createPostgresProjectService({ pool: fake.pool });
  const project = await service.getForTenant({ tenantId: 'tenant-a', projectId: 'project-1' });
  assert.equal(project.id, 'project-1');
  assert.equal(project.revision, 1);
  assert.deepEqual(fake.calls.map(call => call.sql), [
    'BEGIN',
    "SELECT set_config('app.tenant_id', $1, true)",
    'SELECT tenant_id, id, name, revision, document, created_at, updated_at FROM video_studio_projects WHERE tenant_id = $1 AND id = $2 LIMIT 1',
    'COMMIT'
  ]);
  assert.deepEqual(fake.calls[1].values, ['tenant-a']);
  assert.deepEqual(fake.calls[2].values, ['tenant-a', 'project-1']);
  assert.equal(fake.released(), 1);
});

test('list operation returns only rows supplied by tenant-filtered query', async () => {
  const fake = fakePool({ resultFor: async sql => sql.startsWith('SELECT tenant_id') ? { rows: [row(), row({ id: 'project-2' })] } : { rows: [] } });
  const projects = await createPostgresProjectService({ pool: fake.pool }).listForTenant({ tenantId: 'tenant-a' });
  assert.deepEqual(projects.map(project => project.id), ['project-1', 'project-2']);
  assert.match(fake.calls[2].sql, /WHERE tenant_id = \\$1 ORDER BY/);
});

test('create uses parameterized values and normalizes the database record', async () => {
  const fake = fakePool({ resultFor: async sql => sql.startsWith('INSERT') ? { rows: [row({ name: 'বাংলা Studio' })], rowCount: 1 } : { rows: [] } });
  const project = await createPostgresProjectService({ pool: fake.pool }).createForTenant({
    tenantId: 'tenant-a', projectId: 'project-1', name: 'বাংলা Studio', document: { clips: [] }
  });
  assert.equal(project.name, 'বাংলা Studio');
  assert.match(fake.calls[2].sql, /VALUES \\(\\$1, \\$2, \\$3, \\$4::jsonb\\)/);
  assert.deepEqual(fake.calls[2].values, ['tenant-a', 'project-1', 'বাংলা Studio', '{"clips":[]}']);
});

test('duplicate project identifiers map to a safe conflict and roll back', async () => {
  const fake = fakePool({ failAt: 'INSERT' });
  const service = createPostgresProjectService({ pool: fake.pool });
  await assert.rejects(service.createForTenant({ tenantId: 'tenant-a', projectId: 'project-1', name: 'X', document: {} }), error => error.name === 'ProjectConflictError');
  assert.equal(fake.calls.at(-1).sql, 'ROLLBACK');
  assert.equal(fake.released(), 1);
});

test('updates require expected revision and use tenant plus revision compare-and-swap', async () => {
  const fake = fakePool({ resultFor: async sql => sql.startsWith('UPDATE') ? { rows: [row({ name: 'Updated', revision: '2' })], rowCount: 1 } : { rows: [] } });
  const service = createPostgresProjectService({ pool: fake.pool });
  await assert.rejects(service.updateForTenant({ tenantId: 'tenant-a', projectId: 'project-1', patch: { name: 'Updated' } }), /expectedRevision/i);
  const updated = await service.updateForTenant({ tenantId: 'tenant-a', projectId: 'project-1', patch: { name: 'Updated', expectedRevision: 1 } });
  assert.equal(updated.revision, 2);
  assert.match(fake.calls[2].sql, /WHERE tenant_id = \\$1 AND id = \\$2 AND revision = \\$3 RETURNING/);
  assert.deepEqual(fake.calls[2].values, ['tenant-a', 'project-1', 1, 'Updated']);
});

test('stale revision conflicts and delete remains tenant-scoped', async () => {
  const fake = fakePool({ resultFor: async sql => sql.startsWith('UPDATE') ? { rows: [], rowCount: 0 } : sql.startsWith('DELETE') ? { rows: [{ id: 'project-1' }], rowCount: 1 } : { rows: [] } });
  const service = createPostgresProjectService({ pool: fake.pool });
  await assert.rejects(service.updateForTenant({ tenantId: 'tenant-a', projectId: 'project-1', patch: { name: 'X', expectedRevision: 4 } }), error => error.name === 'ProjectConflictError');
  assert.equal(await service.deleteForTenant({ tenantId: 'tenant-a', projectId: 'project-1' }), true);
  assert.match(fake.calls.at(-2).sql, /DELETE FROM video_studio_projects WHERE tenant_id = \\$1 AND id = \\$2 RETURNING id/);
});

test('transaction rolls back on query errors and always releases the client', async () => {
  const fake = fakePool({ failAt: 'SELECT tenant_id' });
  const service = createPostgresProjectService({ pool: fake.pool });
  await assert.rejects(service.getForTenant({ tenantId: 'tenant-a', projectId: 'project-1' }), /database internal detail/);
  assert.equal(fake.calls.at(-1).sql, 'ROLLBACK');
  assert.equal(fake.released(), 1);
});

test('invalid tenant, project and document inputs are rejected before database access', async () => {
  const fake = fakePool();
  const service = createPostgresProjectService({ pool: fake.pool });
  await assert.rejects(service.getForTenant({ tenantId: '../tenant', projectId: 'project-1' }), /path-safe/);
  await assert.rejects(service.getForTenant({ tenantId: 'tenant-a', projectId: 'project/1' }), /path-safe/);
  await assert.rejects(service.createForTenant({ tenantId: 'tenant-a', projectId: 'p', name: 'X', document: [] }), /JSON object/);
  assert.equal(fake.calls.length, 0);
});
