const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;
const COLUMNS = 'tenant_id, id, name, revision, document, created_at, updated_at';

function identifier(value, label) {
  if (typeof value !== 'string' || !ID.test(value)) throw new TypeError(label + ' must be a path-safe identifier.');
  return value;
}

function projectName(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 160) throw new TypeError('Project name must contain 1–160 characters.');
  return value.trim();
}

function projectDocument(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('Project document must be a JSON object.');
  let encoded;
  try { encoded = JSON.stringify(value); } catch { throw new TypeError('Project document must be JSON serializable.'); }
  if (typeof encoded !== 'string' || Buffer.byteLength(encoded) > 25 * 1024 * 1024) throw new RangeError('Project document exceeds the 25 MiB limit.');
  return encoded;
}

function conflict(message = 'Project revision conflict.') {
  return Object.assign(new Error(message), { name: 'ProjectConflictError', code: 'PROJECT_CONFLICT' });
}

function normalizeRow(row) {
  if (!row) return null;
  let document = row.document;
  if (typeof document === 'string') {
    try { document = JSON.parse(document); } catch { throw new Error('Database returned invalid project JSON.'); }
  }
  if (!document || typeof document !== 'object' || Array.isArray(document)) throw new Error('Database returned an invalid project document.');
  const revision = Number(row.revision);
  if (!Number.isSafeInteger(revision) || revision < 1) throw new Error('Database returned an invalid project revision.');
  const createdAt = new Date(row.created_at).toISOString();
  const updatedAt = new Date(row.updated_at).toISOString();
  return Object.freeze({
    tenantId: row.tenant_id,
    id: row.id,
    name: row.name,
    revision,
    document: structuredClone(document),
    createdAt,
    updatedAt
  });
}

export function createPostgresProjectService({ pool } = {}) {
  if (!pool || typeof pool.connect !== 'function') throw new TypeError('A PostgreSQL-compatible connection pool is required.');

  async function withTenantTransaction(tenantIdValue, operation) {
    const tenantId = identifier(tenantIdValue, 'Tenant id');
    const client = await pool.connect();
    let began = false;
    try {
      await client.query('BEGIN');
      began = true;
      await client.query("SELECT set_config('app.tenant_id', $1, true)", [tenantId]);
      const result = await operation(client, tenantId);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      if (began) {
        try { await client.query('ROLLBACK'); } catch {}
      }
      if (error?.code === '23505') throw conflict('A project with this id already exists in the tenant.');
      throw error;
    } finally {
      client.release();
    }
  }

  return Object.freeze({
    async listForTenant({ tenantId }) {
      return withTenantTransaction(tenantId, async (client, tenant) => {
        const result = await client.query(
          'SELECT ' + COLUMNS + ' FROM video_studio_projects WHERE tenant_id = $1 ORDER BY updated_at DESC, id ASC',
          [tenant]
        );
        if (!Array.isArray(result.rows)) throw new Error('PostgreSQL project query returned no row collection.');
        return result.rows.map(normalizeRow);
      });
    },

    async getForTenant({ tenantId, projectId }) {
      const id = identifier(projectId, 'Project id');
      return withTenantTransaction(tenantId, async (client, tenant) => {
        const result = await client.query(
          'SELECT ' + COLUMNS + ' FROM video_studio_projects WHERE tenant_id = $1 AND id = $2 LIMIT 1',
          [tenant, id]
        );
        return normalizeRow(result.rows?.[0] ?? null);
      });
    },

    async createForTenant({ tenantId, projectId, name, document }) {
      const id = identifier(projectId, 'Project id');
      const title = projectName(name);
      const encoded = projectDocument(document);
      return withTenantTransaction(tenantId, async (client, tenant) => {
        const result = await client.query(
          'INSERT INTO video_studio_projects (tenant_id, id, name, document) VALUES ($1, $2, $3, $4::jsonb) RETURNING ' + COLUMNS,
          [tenant, id, title, encoded]
        );
        return normalizeRow(result.rows?.[0]);
      });
    },

    async updateForTenant({ tenantId, projectId, patch }) {
      const id = identifier(projectId, 'Project id');
      if (!patch || !Number.isSafeInteger(patch.expectedRevision) || patch.expectedRevision < 1) {
        throw new TypeError('A positive expectedRevision is required for project updates.');
      }
      const assignments = [];
      const values = [identifier(tenantId, 'Tenant id'), id, patch.expectedRevision];
      if (patch.name !== undefined) {
        values.push(projectName(patch.name));
        assignments.push('name = $' + values.length);
      }
      if (patch.document !== undefined) {
        values.push(projectDocument(patch.document));
        assignments.push('document = $' + values.length + '::jsonb');
      }
      if (assignments.length === 0) throw new TypeError('At least one project field must be updated.');
      assignments.push('revision = revision + 1', 'updated_at = clock_timestamp()');
      return withTenantTransaction(tenantId, async (client, tenant) => {
        values[0] = tenant;
        const result = await client.query(
          'UPDATE video_studio_projects SET ' + assignments.join(', ') +
          ' WHERE tenant_id = $1 AND id = $2 AND revision = $3 RETURNING ' + COLUMNS,
          values
        );
        if (!result.rows?.[0]) throw conflict();
        return normalizeRow(result.rows[0]);
      });
    },

    async deleteForTenant({ tenantId, projectId }) {
      const id = identifier(projectId, 'Project id');
      return withTenantTransaction(tenantId, async (client, tenant) => {
        const result = await client.query(
          'DELETE FROM video_studio_projects WHERE tenant_id = $1 AND id = $2 RETURNING id',
          [tenant, id]
        );
        return (result.rowCount ?? result.rows?.length ?? 0) === 1;
      });
    }
  });
}
