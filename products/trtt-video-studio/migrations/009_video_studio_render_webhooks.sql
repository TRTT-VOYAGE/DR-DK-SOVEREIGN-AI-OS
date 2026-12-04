BEGIN;

CREATE TABLE IF NOT EXISTS video_studio_webhook_deliveries (
  id text NOT NULL CHECK (id ~ '^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$'),
  tenant_id text NOT NULL CHECK (tenant_id ~ '^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$'),
  endpoint_id text NOT NULL CHECK (endpoint_id ~ '^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$'),
  event_id text NOT NULL CHECK (event_id ~ '^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$'),
  event_type text NOT NULL CHECK (event_type ~ '^[a-z][a-z0-9_.-]{1,79}$'),
  endpoint_url varchar(2048) NOT NULL CHECK (endpoint_url LIKE 'https://%'),
  secret_ref varchar(256) NOT NULL CHECK (length(btrim(secret_ref)) BETWEEN 1 AND 256),
  body jsonb NOT NULL CHECK (jsonb_typeof(body) = 'object'),
  status text NOT NULL CHECK (status IN ('queued','delivering','delivered','dead_letter')),
  attempts smallint NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 20),
  available_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  lease_until timestamptz,
  delivered_at timestamptz,
  response_status smallint CHECK (response_status BETWEEN 100 AND 599),
  last_error_code varchar(80),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, endpoint_id, event_id),
  CHECK ((status = 'delivering' AND lease_until IS NOT NULL) OR (status <> 'delivering' AND lease_until IS NULL)),
  CHECK ((status = 'delivered' AND delivered_at IS NOT NULL) OR (status <> 'delivered' AND delivered_at IS NULL))
);

CREATE INDEX IF NOT EXISTS video_studio_webhook_delivery_claim_idx
  ON video_studio_webhook_deliveries (tenant_id, available_at, id)
  WHERE status IN ('queued','delivering');

CREATE INDEX IF NOT EXISTS video_studio_webhook_delivery_dead_idx
  ON video_studio_webhook_deliveries (tenant_id, updated_at DESC)
  WHERE status = 'dead_letter';

ALTER TABLE video_studio_webhook_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_studio_webhook_deliveries FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS video_studio_webhook_deliveries_tenant_isolation ON video_studio_webhook_deliveries;
CREATE POLICY video_studio_webhook_deliveries_tenant_isolation
  ON video_studio_webhook_deliveries
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''))
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''));

COMMENT ON TABLE video_studio_webhook_deliveries IS
  'Tenant-scoped at-least-once render webhook outbox. Secret values are never stored; secret_ref resolves through a secret manager.';

COMMIT;
