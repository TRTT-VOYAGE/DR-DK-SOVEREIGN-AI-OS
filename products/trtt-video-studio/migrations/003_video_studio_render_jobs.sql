BEGIN;

CREATE TABLE IF NOT EXISTS video_studio_render_jobs (
  id text NOT NULL CHECK (id ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$'),
  tenant_id text NOT NULL CHECK (tenant_id ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$'),
  project_id text NOT NULL CHECK (project_id ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$'),
  idempotency_key varchar(200) NOT NULL CHECK (length(btrim(idempotency_key)) BETWEEN 1 AND 200),
  status text NOT NULL CHECK (status IN ('queued','running','succeeded','failed','cancelled')),
  progress smallint NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  attempts smallint NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 20),
  version bigint NOT NULL DEFAULT 1 CHECK (version >= 1),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(payload) = 'object'),
  output_key varchar(512),
  error_message varchar(1000),
  worker_id varchar(128),
  lease_until timestamptz,
  available_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (tenant_id, id),
  CONSTRAINT video_studio_render_jobs_idempotency_unique UNIQUE (tenant_id, idempotency_key),
  CONSTRAINT video_studio_render_jobs_project_fk
    FOREIGN KEY (tenant_id, project_id)
    REFERENCES video_studio_projects (tenant_id, id)
    ON DELETE CASCADE,
  CONSTRAINT video_studio_render_jobs_worker_lease_check CHECK (
    (status = 'running' AND worker_id IS NOT NULL AND lease_until IS NOT NULL)
    OR (status <> 'running' AND worker_id IS NULL AND lease_until IS NULL)
  ),
  CONSTRAINT video_studio_render_jobs_success_output_check CHECK (
    (status = 'succeeded' AND progress = 100 AND output_key IS NOT NULL)
    OR (status <> 'succeeded' AND output_key IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS video_studio_render_jobs_claim_idx
  ON video_studio_render_jobs (tenant_id, available_at, created_at, id)
  WHERE status = 'queued';

CREATE INDEX IF NOT EXISTS video_studio_render_jobs_expired_lease_idx
  ON video_studio_render_jobs (tenant_id, lease_until)
  WHERE status = 'running';

CREATE INDEX IF NOT EXISTS video_studio_render_jobs_project_created_idx
  ON video_studio_render_jobs (tenant_id, project_id, created_at DESC, id DESC);

ALTER TABLE video_studio_render_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_studio_render_jobs FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS video_studio_render_jobs_tenant_isolation ON video_studio_render_jobs;
CREATE POLICY video_studio_render_jobs_tenant_isolation
  ON video_studio_render_jobs
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''))
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''));

COMMENT ON TABLE video_studio_render_jobs IS
  'Durable tenant-scoped render queue. Workers claim jobs with SKIP LOCKED; application transactions set app.tenant_id from a verified server principal.';

COMMIT;
