BEGIN;

CREATE TABLE IF NOT EXISTS video_studio_identity_rate_limits (
  bucket_hash char(64) PRIMARY KEY CHECK (bucket_hash ~ '^[0-9a-f]{64}$'),
  action text NOT NULL CHECK (action ~ '^[a-z_]{3,32}$'),
  dimension text NOT NULL CHECK (dimension IN ('ip', 'account', 'email', 'device', 'key')),
  window_started_at timestamptz NOT NULL,
  hits integer NOT NULL CHECK (hits >= 1 AND hits <= 1000000),
  blocked_until timestamptz,
  updated_at timestamptz NOT NULL,
  CONSTRAINT video_studio_identity_rate_limit_window CHECK (updated_at >= window_started_at),
  CONSTRAINT video_studio_identity_rate_limit_block CHECK (
    blocked_until IS NULL OR blocked_until >= updated_at
  )
);

CREATE INDEX IF NOT EXISTS video_studio_identity_rate_limits_updated_idx
  ON video_studio_identity_rate_limits (updated_at, bucket_hash);

CREATE INDEX IF NOT EXISTS video_studio_identity_rate_limits_blocked_idx
  ON video_studio_identity_rate_limits (blocked_until)
  WHERE blocked_until IS NOT NULL;

CREATE TABLE IF NOT EXISTS video_studio_identity_audit_events (
  id uuid PRIMARY KEY,
  stream_fingerprint char(64) NOT NULL CHECK (stream_fingerprint ~ '^[0-9a-f]{64}$'),
  sequence bigint NOT NULL CHECK (sequence >= 1),
  event_type text NOT NULL CHECK (event_type IN (
    'account_registered', 'account_registration_rejected', 'login_succeeded',
    'login_failed', 'email_verification_requested', 'email_verification_succeeded',
    'password_reset_requested', 'password_reset_completed', 'password_changed',
    'account_suspended', 'account_reactivated', 'account_deactivated',
    'session_created', 'session_rotated', 'session_revoked',
    'sessions_revoked_all', 'rate_limit_triggered', 'authentication_denied',
    'identity_configuration_changed'
  )),
  occurred_at timestamptz NOT NULL,
  event_payload jsonb NOT NULL CHECK (jsonb_typeof(event_payload) = 'object'),
  previous_hash char(64) NOT NULL CHECK (previous_hash ~ '^[0-9a-f]{64}$'),
  event_hash char(64) NOT NULL CHECK (event_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (stream_fingerprint, sequence)
);

CREATE INDEX IF NOT EXISTS video_studio_identity_audit_stream_idx
  ON video_studio_identity_audit_events (stream_fingerprint, sequence DESC);

CREATE INDEX IF NOT EXISTS video_studio_identity_audit_created_idx
  ON video_studio_identity_audit_events (created_at DESC);

CREATE OR REPLACE FUNCTION video_studio_reject_identity_audit_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Video Studio identity audit events are append-only';
END;
$$;

DROP TRIGGER IF EXISTS video_studio_identity_audit_no_update ON video_studio_identity_audit_events;
CREATE TRIGGER video_studio_identity_audit_no_update
  BEFORE UPDATE OR DELETE ON video_studio_identity_audit_events
  FOR EACH ROW EXECUTE FUNCTION video_studio_reject_identity_audit_mutation();

COMMENT ON TABLE video_studio_identity_rate_limits IS
  'Atomic privacy-preserving fixed-window counters. bucket_hash is a dedicated HMAC; raw IP, email, account and device identifiers are not stored.';

COMMENT ON TABLE video_studio_identity_audit_events IS
  'Append-only pseudonymous identity audit stream with per-account hash chaining. The application role should receive INSERT and SELECT only; UPDATE and DELETE are rejected by trigger.';

COMMIT;
