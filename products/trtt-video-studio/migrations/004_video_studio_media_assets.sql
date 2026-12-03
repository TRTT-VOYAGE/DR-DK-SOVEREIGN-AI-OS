BEGIN;

CREATE TABLE IF NOT EXISTS video_studio_media_uploads (
  tenant_id text NOT NULL CHECK (tenant_id ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$'),
  id text NOT NULL CHECK (id ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$'),
  project_id text NOT NULL CHECK (project_id ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$'),
  subject text NOT NULL CHECK (length(btrim(subject)) BETWEEN 1 AND 128),
  object_key varchar(512) NOT NULL CHECK (object_key !~ '(^/|//|(^|/)\.\.?(/|$)|\\)'),
  provider_upload_id varchar(512) NOT NULL,
  file_name varchar(180) NOT NULL CHECK (length(btrim(file_name)) BETWEEN 1 AND 180),
  content_type varchar(160) NOT NULL,
  expected_bytes bigint NOT NULL CHECK (expected_bytes BETWEEN 1 AND 2147483648),
  checksum_sha256 char(64) NOT NULL CHECK (checksum_sha256 ~ '^[a-f0-9]{64}$'),
  part_size integer NOT NULL CHECK (part_size BETWEEN 5242880 AND 67108864),
  expected_parts integer NOT NULL CHECK (expected_parts BETWEEN 1 AND 10000),
  status text NOT NULL CHECK (status IN ('initiated','completing','completed','aborted','failed','expired')),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  completed_at timestamptz,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, object_key),
  CONSTRAINT video_studio_media_upload_project_fk
    FOREIGN KEY (tenant_id, project_id)
    REFERENCES video_studio_projects (tenant_id, id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS video_studio_media_upload_expiry_idx
  ON video_studio_media_uploads (tenant_id, expires_at)
  WHERE status = 'initiated';

CREATE TABLE IF NOT EXISTS video_studio_media_assets (
  tenant_id text NOT NULL CHECK (tenant_id ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$'),
  id text NOT NULL CHECK (id ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$'),
  project_id text NOT NULL CHECK (project_id ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$'),
  subject text NOT NULL CHECK (length(btrim(subject)) BETWEEN 1 AND 128),
  object_key varchar(512) NOT NULL,
  file_name varchar(180) NOT NULL,
  content_type varchar(160) NOT NULL,
  size_bytes bigint NOT NULL CHECK (size_bytes BETWEEN 1 AND 2147483648),
  checksum_sha256 char(64) NOT NULL CHECK (checksum_sha256 ~ '^[a-f0-9]{64}$'),
  status text NOT NULL CHECK (status IN ('active','deleting','deleted')),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  deleted_at timestamptz,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, object_key),
  CONSTRAINT video_studio_media_asset_project_fk
    FOREIGN KEY (tenant_id, project_id)
    REFERENCES video_studio_projects (tenant_id, id)
    ON DELETE CASCADE,
  CONSTRAINT video_studio_media_asset_delete_timestamp_check
    CHECK ((status = 'deleted' AND deleted_at IS NOT NULL) OR (status <> 'deleted' AND deleted_at IS NULL))
);

CREATE INDEX IF NOT EXISTS video_studio_media_assets_project_created_idx
  ON video_studio_media_assets (tenant_id, project_id, created_at DESC, id DESC)
  WHERE status = 'active';

ALTER TABLE video_studio_media_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_studio_media_uploads FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS video_studio_media_uploads_tenant_isolation ON video_studio_media_uploads;
CREATE POLICY video_studio_media_uploads_tenant_isolation
  ON video_studio_media_uploads
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''))
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''));

ALTER TABLE video_studio_media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_studio_media_assets FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS video_studio_media_assets_tenant_isolation ON video_studio_media_assets;
CREATE POLICY video_studio_media_assets_tenant_isolation
  ON video_studio_media_assets
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''))
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''));

COMMENT ON TABLE video_studio_media_uploads IS
  'Private multipart upload sessions. Provider upload IDs are server-only and must never be exposed to browser clients.';
COMMENT ON TABLE video_studio_media_assets IS
  'Tenant-scoped private media metadata. Object bytes remain in the configured private object store.';

COMMIT;
