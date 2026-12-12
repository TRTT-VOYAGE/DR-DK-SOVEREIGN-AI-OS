function requirePool(pool) {
  if (!pool || typeof pool.connect !== 'function') throw new TypeError('A PostgreSQL pool with connect() is required.');
}

function requiredText(value, label, maximum) {
  if (typeof value !== 'string' || value.length < 1 || value.length > maximum || value.trim() !== value) {
    throw new TypeError(label + ' is invalid.');
  }
  return value;
}

function safeEpoch(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) throw new TypeError(label + ' must be a non-negative safe integer.');
  return value;
}

function safeIssuer(value) {
  const issuer = requiredText(value, 'Identity issuer', 512);
  if (!issuer.startsWith('https://')) throw new TypeError('Identity issuer must use HTTPS.');
  return issuer;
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

const ACCOUNT_COLUMNS = `
  id, email, password_hash, status,
  CASE WHEN email_verified_at IS NULL THEN NULL
    ELSE floor(extract(epoch from email_verified_at))::bigint END AS email_verified_at,
  floor(extract(epoch from created_at))::bigint AS created_at,
  floor(extract(epoch from updated_at))::bigint AS updated_at,
  CASE WHEN last_login_at IS NULL THEN NULL
    ELSE floor(extract(epoch from last_login_at))::bigint END AS last_login_at
`;

async function transaction(pool, work) {
  const client = await pool.connect();
  let active = false;
  try {
    await client.query('BEGIN');
    active = true;
    const value = await work(client);
    await client.query('COMMIT');
    active = false;
    return value;
  } catch (error) {
    if (active) {
      try { await client.query('ROLLBACK'); } catch { /* preserve original failure */ }
    }
    throw error;
  } finally {
    client.release();
  }
}

function stateConflict(message, code = 'IDENTITY_STATE_CONFLICT') {
  const error = new Error(message);
  error.code = code;
  return error;
}

async function revokeAccountSessions(client, issuer, accountId, at) {
  await client.query(
    `UPDATE video_studio_sessions
     SET revoked_at = to_timestamp($3)
     WHERE issuer = $1 AND subject = $2 AND revoked_at IS NULL`,
    [issuer, accountId, at]
  );
}

/**
 * Transactional account/challenge/session transitions for production
 * PostgreSQL deployments. Password hashing occurs before entering a database
 * transaction; the caller must pass the newly computed encoded hash.
 */
export function createPostgresIdentityAtomicLifecycle({ pool } = {}) {
  requirePool(pool);

  return Object.freeze({
    async verifyEmailChallenge({ tokenHash, verifiedAt } = {}) {
      requiredText(tokenHash, 'Challenge token hash', 64);
      if (!/^[a-f0-9]{64}$/.test(tokenHash)) throw new TypeError('Challenge token hash must be SHA-256 hex.');
      const now = safeEpoch(verifiedAt, 'Verification time');
      return transaction(pool, async client => {
        const selected = await client.query(
          `SELECT challenge.account_id, account.status
           FROM video_studio_identity_challenges AS challenge
           JOIN video_studio_accounts AS account ON account.id = challenge.account_id
           WHERE challenge.token_hash = $1 AND challenge.purpose = 'verification'
             AND challenge.consumed_at IS NULL AND challenge.expires_at > to_timestamp($2)
             AND account.status = 'pending_verification'
             AND account.email_verified_at IS NULL
           FOR UPDATE OF challenge, account`,
          [tokenHash, now]
        );
        if (selected.rowCount !== 1) return null;
        const accountId = selected.rows[0].account_id;
        const consumed = await client.query(
          `UPDATE video_studio_identity_challenges
           SET consumed_at = to_timestamp($2)
           WHERE token_hash = $1 AND consumed_at IS NULL
           RETURNING id`,
          [tokenHash, now]
        );
        if (consumed.rowCount !== 1) throw stateConflict('Verification challenge was concurrently consumed.');
        const updated = await client.query(
          `UPDATE video_studio_accounts
           SET status = 'active', email_verified_at = to_timestamp($2), updated_at = to_timestamp($2)
           WHERE id = $1 AND status = 'pending_verification' AND email_verified_at IS NULL
           RETURNING ${ACCOUNT_COLUMNS}`,
          [accountId, now]
        );
        if (updated.rowCount !== 1) throw stateConflict('Account verification state changed concurrently.');
        return accountRow(updated.rows[0]);
      });
    },

    async completePasswordReset({ tokenHash, passwordHash, changedAt, issuer } = {}) {
      requiredText(tokenHash, 'Challenge token hash', 64);
      if (!/^[a-f0-9]{64}$/.test(tokenHash)) throw new TypeError('Challenge token hash must be SHA-256 hex.');
      requiredText(passwordHash, 'Password hash', 2048);
      const now = safeEpoch(changedAt, 'Password changed at');
      const trustedIssuer = safeIssuer(issuer);
      return transaction(pool, async client => {
        const selected = await client.query(
          `SELECT challenge.account_id
           FROM video_studio_identity_challenges AS challenge
           JOIN video_studio_accounts AS account ON account.id = challenge.account_id
           WHERE challenge.token_hash = $1 AND challenge.purpose = 'password_reset'
             AND challenge.consumed_at IS NULL AND challenge.expires_at > to_timestamp($2)
             AND account.status = 'active' AND account.email_verified_at IS NOT NULL
           FOR UPDATE OF challenge, account`,
          [tokenHash, now]
        );
        if (selected.rowCount !== 1) return null;
        const accountId = selected.rows[0].account_id;
        const consumed = await client.query(
          `UPDATE video_studio_identity_challenges
           SET consumed_at = to_timestamp($2)
           WHERE token_hash = $1 AND consumed_at IS NULL
           RETURNING id`,
          [tokenHash, now]
        );
        if (consumed.rowCount !== 1) throw stateConflict('Password-reset challenge was concurrently consumed.');
        const updated = await client.query(
          `UPDATE video_studio_accounts
           SET password_hash = $2, updated_at = to_timestamp($3)
           WHERE id = $1 AND status = 'active' AND email_verified_at IS NOT NULL
           RETURNING id`,
          [accountId, passwordHash, now]
        );
        if (updated.rowCount !== 1) throw stateConflict('Account password state changed concurrently.');
        await revokeAccountSessions(client, trustedIssuer, accountId, now);
        return Object.freeze({ accountId, changedAt: now });
      });
    },

    async changePasswordAndRevokeSessions({
      accountId, expectedPasswordHash, passwordHash, changedAt, issuer
    } = {}) {
      requiredText(accountId, 'Account id', 128);
      requiredText(expectedPasswordHash, 'Expected password hash', 2048);
      requiredText(passwordHash, 'New password hash', 2048);
      const now = safeEpoch(changedAt, 'Password changed at');
      const trustedIssuer = safeIssuer(issuer);
      return transaction(pool, async client => {
        const updated = await client.query(
          `UPDATE video_studio_accounts
           SET password_hash = $3, updated_at = to_timestamp($4)
           WHERE id = $1 AND password_hash = $2
             AND status = 'active' AND email_verified_at IS NOT NULL
           RETURNING id`,
          [accountId, expectedPasswordHash, passwordHash, now]
        );
        if (updated.rowCount !== 1) throw stateConflict('Password changed concurrently; authenticate again.', 'PASSWORD_CHANGE_CONFLICT');
        await revokeAccountSessions(client, trustedIssuer, accountId, now);
        return true;
      });
    },

    async deactivateAccountAndRevokeSessions({ accountId, changedAt, issuer } = {}) {
      requiredText(accountId, 'Account id', 128);
      const now = safeEpoch(changedAt, 'Account deactivation time');
      const trustedIssuer = safeIssuer(issuer);
      return transaction(pool, async client => {
        const updated = await client.query(
          `UPDATE video_studio_accounts
           SET status = 'deactivated', updated_at = to_timestamp($2)
           WHERE id = $1 AND status = 'active' AND email_verified_at IS NOT NULL
           RETURNING ${ACCOUNT_COLUMNS}`,
          [accountId, now]
        );
        if (updated.rowCount !== 1) return null;
        await revokeAccountSessions(client, trustedIssuer, accountId, now);
        return accountRow(updated.rows[0]);
      });
    }
  });
}
