BEGIN;

CREATE TABLE IF NOT EXISTS video_studio_identity_email_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES video_studio_accounts(id) ON DELETE CASCADE,
  purpose text NOT NULL CHECK (purpose IN ('verification', 'password_reset')),
  token_hash char(64) NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  key_id text NOT NULL CHECK (length(key_id) BETWEEN 1 AND 256),
  ciphertext text NOT NULL CHECK (length(ciphertext) BETWEEN 1 AND 65536),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0 AND attempts <= 100),
  available_at timestamptz NOT NULL,
  locked_until timestamptz,
  lease_token uuid,
  delivered_at timestamptz,
  dead_letter_at timestamptz,
  last_error_code text CHECK (last_error_code IS NULL OR last_error_code ~ '^[A-Z0-9_]{1,64}$'),
  created_at timestamptz NOT NULL,
  CONSTRAINT video_studio_identity_outbox_lease_pair CHECK (
    (locked_until IS NULL AND lease_token IS NULL) OR
    (locked_until IS NOT NULL AND lease_token IS NOT NULL)
  ),
  CONSTRAINT video_studio_identity_outbox_terminal CHECK (
    NOT (delivered_at IS NOT NULL AND dead_letter_at IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS video_studio_identity_outbox_ready_idx
  ON video_studio_identity_email_outbox (available_at, created_at)
  WHERE delivered_at IS NULL AND dead_letter_at IS NULL;

CREATE INDEX IF NOT EXISTS video_studio_identity_outbox_lease_idx
  ON video_studio_identity_email_outbox (locked_until)
  WHERE delivered_at IS NULL AND dead_letter_at IS NULL AND locked_until IS NOT NULL;

COMMENT ON TABLE video_studio_identity_email_outbox IS
  'Encrypted identity mail payloads. Ciphertext only; encryption keys are held by an external KMS adapter. A worker claims rows with SKIP LOCKED and lease-token compare-and-set transitions.';

COMMIT;
