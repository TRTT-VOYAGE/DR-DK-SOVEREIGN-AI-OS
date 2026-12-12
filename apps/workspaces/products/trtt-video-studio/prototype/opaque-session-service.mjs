import { createHash, randomBytes } from 'node:crypto';

const TOKEN_BYTES = 32;
const DEFAULT_TTL_SECONDS = 60 * 60;
const MAX_TTL_SECONDS = 60 * 60 * 24 * 30;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function tokenHash(token) {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

function requiredText(value, label, max = 256) {
  if (typeof value !== 'string' || value.length < 1 || value.length > max || value.trim() !== value) {
    throw new TypeError(label + ' must be a non-empty trimmed string of at most ' + max + ' characters.');
  }
  return value;
}

function safeEpoch(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) throw new TypeError(label + ' must be a non-negative safe integer.');
  return value;
}

function publicSession(row) {
  return Object.freeze({
    id: row.id,
    issuer: row.issuer,
    subject: row.subject,
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
    lastSeenAt: row.lastSeenAt ?? null
  });
}

/**
 * Opaque bearer-session lifecycle using a durable repository adapter.
 *
 * The raw token is returned exactly once and is never persisted. The adapter
 * stores only SHA-256 token digests and must implement atomic consume/rotate
 * semantics for concurrent requests. This class does not provide a database.
 */
export function createOpaqueSessionService({
  repository, clock = () => Date.now(), random = randomBytes,
  ttlSeconds = DEFAULT_TTL_SECONDS, tokenBytes = TOKEN_BYTES
} = {}) {
  const methods = ['insertSession', 'findActiveSessionByTokenHash', 'touchSession', 'revokeSession', 'consumeAndRotateSession'];
  if (!repository || methods.some(name => typeof repository[name] !== 'function')) {
    throw new TypeError('A durable session repository implementing the complete lifecycle is required.');
  }
  if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds < 60 || ttlSeconds > MAX_TTL_SECONDS) {
    throw new RangeError('Session TTL must be between 60 seconds and 30 days.');
  }
  if (tokenBytes !== TOKEN_BYTES) throw new RangeError('Opaque session tokens must contain exactly 256 bits of entropy.');

  function nowSeconds() {
    return Math.floor(safeEpoch(clock(), 'Clock value') / 1000);
  }

  function newToken() {
    const bytes = random(TOKEN_BYTES);
    if (!bytes || bytes.length !== TOKEN_BYTES) throw new Error('Secure random source returned an invalid token.');
    return bytes.toString('base64url');
  }

  async function create({ issuer, subject, metadata = {} } = {}) {
    issuer = requiredText(issuer, 'Issuer', 512);
    subject = requiredText(subject, 'Subject', 512);
    if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) throw new TypeError('Session metadata must be an object.');
    const issuedAt = nowSeconds();
    const token = newToken();
    const row = await repository.insertSession({
      tokenHash: tokenHash(token), issuer, subject,
      createdAt: issuedAt, expiresAt: issuedAt + ttlSeconds,
      metadata: structuredClone(metadata), revokedAt: null
    });
    if (!row || typeof row.id !== 'string' || !row.id) throw new Error('Session repository returned an invalid session record.');
    return Object.freeze({ token, session: publicSession(row) });
  }

  async function authenticate(token) {
    if (typeof token !== 'string' || !TOKEN_PATTERN.test(token)) return null;
    const now = nowSeconds();
    const row = await repository.findActiveSessionByTokenHash({ tokenHash: tokenHash(token), now });
    if (!row || row.revokedAt != null || row.expiresAt <= now) return null;
    if (typeof row.id !== 'string' || typeof row.issuer !== 'string' || typeof row.subject !== 'string') {
      throw new Error('Session repository returned a malformed active session.');
    }
    await repository.touchSession({ sessionId: row.id, lastSeenAt: now });
    return Object.freeze({ verified: true, issuer: row.issuer, subject: row.subject, session: publicSession({ ...row, lastSeenAt: now }) });
  }

  async function revoke(token) {
    if (typeof token !== 'string' || !TOKEN_PATTERN.test(token)) return false;
    return (await repository.revokeSession({ tokenHash: tokenHash(token), revokedAt: nowSeconds() })) === true;
  }

  async function rotate(token) {
    if (typeof token !== 'string' || !TOKEN_PATTERN.test(token)) return null;
    const now = nowSeconds();
    const replacement = newToken();
    const result = await repository.consumeAndRotateSession({
      oldTokenHash: tokenHash(token), newTokenHash: tokenHash(replacement),
      now, expiresAt: now + ttlSeconds
    });
    if (!result || result.consumed !== true || !result.session) return null;
    return Object.freeze({ token: replacement, session: publicSession(result.session) });
  }

  async function revokeAllForSubject({ issuer, subject, revokedAt = nowSeconds() } = {}) {
    issuer = requiredText(issuer, 'Issuer', 512);
    subject = requiredText(subject, 'Subject', 512);
    safeEpoch(revokedAt, 'Revocation time');
    if (typeof repository.revokeAllSessionsForSubject !== 'function') {
      throw new TypeError('Session repository does not support subject-wide revocation.');
    }
    return repository.revokeAllSessionsForSubject({ issuer, subject, revokedAt });
  }

  return Object.freeze({ create, authenticate, revoke, rotate, revokeAllForSubject });
}
