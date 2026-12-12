CREATE TABLE IF NOT EXISTS video_studio_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash char(64) NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  issuer text NOT NULL CHECK (length(issuer) BETWEEN 1 AND 512),
  subject text NOT NULL CHECK (length(subject) BETWEEN 1 AND 512),
  created_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  last_seen_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata) = 'object'),
  CONSTRAINT video_studio_sessions_expiry_after_creation CHECK (expires_at > created_at),
  CONSTRAINT video_studio_sessions_revocation_after_creation CHECK (revoked_at IS NULL OR revoked_at >= created_at)
);

CREATE INDEX IF NOT EXISTS video_studio_sessions_subject_expiry_idx
  ON video_studio_sessions (issuer, subject, expires_at DESC);

CREATE INDEX IF NOT EXISTS video_studio_sessions_expiry_cleanup_idx
  ON video_studio_sessions (expires_at)
  WHERE revoked_at IS NULL;

COMMENT ON TABLE video_studio_sessions IS
  'Opaque Video Studio sessions. Stores only SHA-256 token digests; raw bearer tokens are never persisted.';
