BEGIN;

CREATE TABLE IF NOT EXISTS video_studio_projects (
  tenant_id text NOT NULL CHECK (tenant_id ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$'),
  id text NOT NULL CHECK (id ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$'),
  name varchar(160) NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 160),
  revision bigint NOT NULL DEFAULT 1 CHECK (revision >= 1),
  document jsonb NOT NULL CHECK (jsonb_typeof(document) = 'object'),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (tenant_id, id)
);

CREATE INDEX IF NOT EXISTS video_studio_projects_tenant_updated_idx
  ON video_studio_projects (tenant_id, updated_at DESC, id ASC);

ALTER TABLE video_studio_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_studio_projects FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS video_studio_projects_tenant_isolation ON video_studio_projects;
CREATE POLICY video_studio_projects_tenant_isolation
  ON video_studio_projects
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''))
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''));

COMMENT ON TABLE video_studio_projects IS
  'Tenant-scoped Video Studio project documents. Application transactions must set app.tenant_id from a verified server-side principal.';

COMMIT;
