function requirePool(pool) {
  if (!pool || typeof pool.query !== 'function') {
    throw new TypeError('A PostgreSQL query pool is required.');
  }
}

function accountRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    status: row.status,
    emailVerifiedAt: row.email_verified_at == null ? null : Number(row.email_verified_at),
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
    lastLoginAt: row.last_login_at == null ? null : Number(row.last_login_at)
  };
}

function challengeRow(row) {
  if (!row) return null;
  return {
    accountId: row.account_id,
    purpose: row.purpose,
    tokenHash: row.token_hash,
    createdAt: Number(row.created_at),
    expiresAt: Number(row.expires_at),
    consumedAt: row.consumed_at == null ? null : Number(row.consumed_at)
  };
}

const ACCOUNT_COLUMNS = `
  id, email, password_hash, status,
  CASE WHEN email_verified_at IS NULL THEN NULL
    ELSE floor(extract(epoch from email_verified_at))::bigint END AS email_verified_at,
  floor(extract(epoch from created_at))::bigint AS created_at,
  floor(extract(epoch from updated_at))::bigint AS updated_at,
  CASE WHEN last_login_at IS NULL THEN NULL
    ELSE floor(extract(epoch from last_login_at))::bigint END AS last_login_at
`;

function requireText(value, label, maximum) {
  if (typeof value !== 'string' || value.length < 1 || value.length > maximum) {
    throw new TypeError(label + ' is invalid.');
  }
  return value;
}

function requireEpoch(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(label + ' must be a non-negative safe integer.');
  }
  return value;
}

function requireTokenHash(value) {
  if (typeof value !== 'string' || !/^[0-9a-f]{64}$/.test(value)) {
    throw new TypeError('Challenge token hash must be a SHA-256 digest.');
  }
  return value;
}

/**
 * PostgreSQL account and one-time challenge adapters for the T14 identity
 * lifecycle. SQL values are always parameterized. The application role should
 * have only the minimum privileges required by these methods.
 */
export function createPostgresIdentityRepository({ pool } = {}) {
  requirePool(pool);

  const accounts = Object.freeze({
    async createAccount(input) {
      const email = requireText(input.email, 'Email', 254);
      const passwordHash = requireText(input.passwordHash, 'Password hash', 2048);
      const status = requireText(input.status, 'Account status', 32);
      const createdAt = requireEpoch(input.createdAt, 'Created at');
      const updatedAt = requireEpoch(input.updatedAt, 'Updated at');
      const result = await pool.query(
        `INSERT INTO video_studio_accounts
          (email, password_hash, status, email_verified_at, created_at, updated_at)
         VALUES ($1, $2, $3, NULL, to_timestamp($4), to_timestamp($5))
         RETURNING ${ACCOUNT_COLUMNS}`,
        [email, passwordHash, status, createdAt, updatedAt]
      );
      return accountRow(result.rows[0]);
    },

    async findAccountByEmail({ email }) {
      requireText(email, 'Email', 254);
      const result = await pool.query(
        `SELECT ${ACCOUNT_COLUMNS}
         FROM video_studio_accounts
         WHERE email = $1
         LIMIT 1`,
        [email]
      );
      return accountRow(result.rows[0]);
    },

    async findAccountById({ accountId }) {
      requireText(accountId, 'Account id', 128);
      const result = await pool.query(
        `SELECT ${ACCOUNT_COLUMNS}
         FROM video_studio_accounts
         WHERE id = $1
         LIMIT 1`,
        [accountId]
      );
      return accountRow(result.rows[0]);
    },

    async updatePasswordHash({ accountId, passwordHash, changedAt }) {
      requireText(accountId, 'Account id', 128);
      requireText(passwordHash, 'Password hash', 2048);
      requireEpoch(changedAt, 'Password changed at');
      const result = await pool.query(
        `UPDATE video_studio_accounts
         SET password_hash = $2, updated_at = to_timestamp($3)
         WHERE id = $1 AND status = 'active'
         RETURNING ${ACCOUNT_COLUMNS}`,
        [accountId, passwordHash, changedAt]
      );
      if (result.rowCount !== 1) {
        const error = new Error('Active account was not found for password update.');
        error.code = 'ACCOUNT_NOT_ACTIVE';
        throw error;
      }
      return accountRow(result.rows[0]);
    },

    async markEmailVerified({ accountId, verifiedAt, expectedStatus }) {
      requireText(accountId, 'Account id', 128);
      requireEpoch(verifiedAt, 'Verified at');
      if (expectedStatus !== 'pending_verification') {
        throw new TypeError('Email verification may only transition a pending account.');
      }
      const result = await pool.query(
        `UPDATE video_studio_accounts
         SET status = 'active',
             email_verified_at = to_timestamp($2),
             updated_at = to_timestamp($2)
         WHERE id = $1 AND status = 'pending_verification'
           AND email_verified_at IS NULL
         RETURNING ${ACCOUNT_COLUMNS}`,
        [accountId, verifiedAt]
      );
      if (result.rowCount !== 1) {
        const error = new Error('Account verification state changed.');
        error.code = 'ACCOUNT_STATE_CONFLICT';
        throw error;
      }
      return accountRow(result.rows[0]);
    },

    async setAccountStatus({ accountId, status, changedAt, expectedStatus }) {
      requireText(accountId, 'Account id', 128);
      if (!['active', 'suspended', 'deactivated'].includes(status)) {
        throw new TypeError('Requested account status is invalid.');
      }
      if (!['active', 'suspended', 'deactivated'].includes(expectedStatus)) {
        throw new TypeError('Expected account status is invalid.');
      }
      requireEpoch(changedAt, 'Status changed at');
      const result = await pool.query(
        `UPDATE video_studio_accounts
         SET status = $2, updated_at = to_timestamp($3)
         WHERE id = $1 AND status = $4
         RETURNING ${ACCOUNT_COLUMNS}`,
        [accountId, status, changedAt, expectedStatus]
      );
      if (result.rowCount !== 1) {
        const error = new Error('Account status transition conflicted.');
        error.code = 'ACCOUNT_STATE_CONFLICT';
        throw error;
      }
      return accountRow(result.rows[0]);
    },

    async touchLogin({ accountId, lastLoginAt }) {
      requireText(accountId, 'Account id', 128);
      requireEpoch(lastLoginAt, 'Last login at');
      const result = await pool.query(
        `UPDATE video_studio_accounts
         SET last_login_at = to_timestamp($2), updated_at = GREATEST(updated_at, to_timestamp($2))
         WHERE id = $1 AND status = 'active' AND email_verified_at IS NOT NULL
         RETURNING id`,
        [accountId, lastLoginAt]
      );
      return result.rowCount === 1;
    }
  });

  const challenges = Object.freeze({
    async insertChallenge(input) {
      requireText(input.accountId, 'Account id', 128);
      requireTokenHash(input.tokenHash);
      if (!['verification', 'password_reset'].includes(input.purpose)) {
        throw new TypeError('Challenge purpose is invalid.');
      }
      const createdAt = requireEpoch(input.createdAt, 'Challenge created at');
      const expiresAt = requireEpoch(input.expiresAt, 'Challenge expires at');
      if (expiresAt <= createdAt) throw new RangeError('Challenge expiry must follow creation.');
      const result = await pool.query(
        `INSERT INTO video_studio_identity_challenges
          (account_id, purpose, token_hash, created_at, expires_at, consumed_at)
         VALUES ($1, $2, $3, to_timestamp($4), to_timestamp($5), NULL)
         RETURNING id`,
        [input.accountId, input.purpose, input.tokenHash, createdAt, expiresAt]
      );
      return result.rowCount === 1;
    },

    async consumeChallenge({ tokenHash, purpose, consumedAt, requireUnexpiredAt }) {
      requireTokenHash(tokenHash);
      if (!['verification', 'password_reset'].includes(purpose)) {
        throw new TypeError('Challenge purpose is invalid.');
      }
      const now = requireEpoch(consumedAt, 'Challenge consumed at');
      const expiryCheck = requireEpoch(requireUnexpiredAt, 'Challenge expiry check');
      const result = await pool.query(
        `UPDATE video_studio_identity_challenges
         SET consumed_at = to_timestamp($3)
         WHERE token_hash = $1 AND purpose = $2
           AND consumed_at IS NULL AND expires_at > to_timestamp($4)
         RETURNING account_id, purpose, token_hash,
           floor(extract(epoch from created_at))::bigint AS created_at,
           floor(extract(epoch from expires_at))::bigint AS expires_at,
           floor(extract(epoch from consumed_at))::bigint AS consumed_at`,
        [tokenHash, purpose, now, expiryCheck]
      );
      return challengeRow(result.rows[0]);
    }
  });

  return Object.freeze({ accounts, challenges });
}
