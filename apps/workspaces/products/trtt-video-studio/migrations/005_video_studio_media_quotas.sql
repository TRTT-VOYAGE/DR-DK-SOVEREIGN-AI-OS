BEGIN;

-- Quota rows are created/updated by trusted tenant administration. There is no
-- implicit free quota: media ingestion fails closed until a tenant limit exists.
CREATE TABLE IF NOT EXISTS video_studio_media_quotas (
  tenant_id text PRIMARY KEY CHECK (tenant_id ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$'),
  limit_bytes bigint NOT NULL CHECK (limit_bytes >= 0),
  used_bytes bigint NOT NULL DEFAULT 0 CHECK (used_bytes >= 0),
  reserved_bytes bigint NOT NULL DEFAULT 0 CHECK (reserved_bytes >= 0),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  CONSTRAINT video_studio_media_quota_within_limit
    CHECK (used_bytes + reserved_bytes <= limit_bytes)
);

CREATE TABLE IF NOT EXISTS video_studio_media_quota_reservations (
  tenant_id text NOT NULL,
  reservation_id text NOT NULL CHECK (reservation_id ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$'),
  project_id text NOT NULL CHECK (project_id ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$'),
  bytes bigint NOT NULL CHECK (bytes BETWEEN 1 AND 2147483648),
  status text NOT NULL CHECK (status IN ('reserved','committed','released')),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (tenant_id, reservation_id),
  CONSTRAINT video_studio_media_quota_reservation_tenant_fk
    FOREIGN KEY (tenant_id) REFERENCES video_studio_media_quotas (tenant_id)
    ON DELETE CASCADE,
  CONSTRAINT video_studio_media_quota_reservation_project_fk
    FOREIGN KEY (tenant_id, project_id)
    REFERENCES video_studio_projects (tenant_id, id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS video_studio_media_quota_reservations_state_idx
  ON video_studio_media_quota_reservations (tenant_id, status, updated_at);

ALTER TABLE video_studio_media_quotas ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_studio_media_quotas FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS video_studio_media_quotas_tenant_isolation ON video_studio_media_quotas;
CREATE POLICY video_studio_media_quotas_tenant_isolation
  ON video_studio_media_quotas
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''))
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''));

ALTER TABLE video_studio_media_quota_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_studio_media_quota_reservations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS video_studio_media_quota_reservations_tenant_isolation ON video_studio_media_quota_reservations;
CREATE POLICY video_studio_media_quota_reservations_tenant_isolation
  ON video_studio_media_quota_reservations
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''))
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''));

COMMENT ON TABLE video_studio_media_quotas IS
  'Trusted tenant media quota balances. Tenant limit rows must be provisioned by an authorized operator.';
COMMENT ON TABLE video_studio_media_quota_reservations IS
  'Idempotent per-upload byte reservations; all balance transitions lock the tenant quota row.';

COMMIT;
