CREATE TABLE IF NOT EXISTS video_studio_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL CHECK (length(password_hash) BETWEEN 16 AND 2048),
  status text NOT NULL CHECK (status IN ('pending_verification', 'active', 'suspended', 'deactivated')),
  email_verified_at timestamptz,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  last_login_at timestamptz,
  CONSTRAINT video_studio_accounts_email_normalized CHECK (
    length(email) BETWEEN 3 AND 254 AND email = lower(email) AND position('@' IN email) > 1
  ),
  CONSTRAINT video_studio_accounts_verification_state CHECK (
    (status = 'pending_verification' AND email_verified_at IS NULL) OR
    (status <> 'pending_verification' AND email_verified_at IS NOT NULL)
  ),
  CONSTRAINT video_studio_accounts_updated_after_creation CHECK (updated_at >= created_at)
);

CREATE INDEX IF NOT EXISTS video_studio_accounts_status_created_idx
  ON video_studio_accounts (status, created_at DESC);

CREATE TABLE IF NOT EXISTS video_studio_identity_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES video_studio_accounts(id) ON DELETE CASCADE,
  purpose text NOT NULL CHECK (purpose IN ('verification', 'password_reset')),
  token_hash char(64) NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  CONSTRAINT video_studio_identity_challenges_expiry CHECK (expires_at > created_at),
  CONSTRAINT video_studio_identity_challenges_consumed CHECK (
    consumed_at IS NULL OR consumed_at >= created_at
  )
);

CREATE INDEX IF NOT EXISTS video_studio_identity_challenges_active_idx
  ON video_studio_identity_challenges (account_id, purpose, expires_at DESC)
  WHERE consumed_at IS NULL;

COMMENT ON TABLE video_studio_accounts IS
  'Video Studio identity accounts. Password hashes are produced by an injected Argon2id-compatible hasher; raw passwords are never stored.';

COMMENT ON TABLE video_studio_identity_challenges IS
  'Single-use email verification and password reset challenges. Stores SHA-256 token digests only.';
