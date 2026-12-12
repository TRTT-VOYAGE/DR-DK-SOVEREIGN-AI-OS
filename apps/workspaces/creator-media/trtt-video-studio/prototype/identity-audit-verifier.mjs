import { createHash } from 'node:crypto';

const HASH = /^[a-f0-9]{64}$/;
const ZERO_HASH = '0'.repeat(64);
const EVENT_TYPES = new Set([
  'account_registered', 'account_registration_rejected', 'login_succeeded',
  'login_failed', 'email_verification_requested', 'email_verification_succeeded',
  'password_reset_requested', 'password_reset_completed', 'password_changed',
  'account_suspended', 'account_reactivated', 'account_deactivated',
  'session_created', 'session_rotated', 'session_revoked',
  'sessions_revoked_all', 'rate_limit_triggered', 'authentication_denied',
  'identity_configuration_changed'
]);

function canonical(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
}

function invalid(reason, index = null) {
  return Object.freeze({ valid: false, reason, index });
}

function validEventPayload(event) {
  if (!event || typeof event !== 'object' || Array.isArray(event) ||
      typeof event.id !== 'string' || !event.id ||
      !EVENT_TYPES.has(event.eventType) ||
      !Number.isSafeInteger(event.occurredAt) || event.occurredAt < 0 ||
      !HASH.test(event.actorFingerprint) ||
      (event.accountFingerprint !== null && !HASH.test(event.accountFingerprint)) ||
      (event.ipFingerprint !== null && !HASH.test(event.ipFingerprint)) ||
      (event.userAgentFingerprint !== null && !HASH.test(event.userAgentFingerprint)) ||
      !event.metadata || typeof event.metadata !== 'object' || Array.isArray(event.metadata)) return false;
  return true;
}

/**
 * Verifies one or more contiguous pages of a pseudonymous audit hash chain.
 * The caller persists the returned sequence/hash checkpoint between pages.
 * This is tamper-evidence, not a digital signature or a substitute for
 * protecting the database and audit HMAC key.
 */
export function verifyIdentityAuditChainPage({
  events,
  streamFingerprint,
  expectedPreviousHash = ZERO_HASH,
  expectedPreviousSequence = 0
} = {}) {
  if (typeof streamFingerprint !== 'string' || !HASH.test(streamFingerprint)) {
    throw new TypeError('Audit stream fingerprint is invalid.');
  }
  if (!HASH.test(expectedPreviousHash)) throw new TypeError('Previous audit hash is invalid.');
  if (!Number.isSafeInteger(expectedPreviousSequence) || expectedPreviousSequence < 0) {
    throw new TypeError('Previous audit sequence is invalid.');
  }
  if (!Array.isArray(events) || events.length > 500) throw new RangeError('Audit verification page must contain 0..500 events.');
  let previousHash = expectedPreviousHash;
  let sequence = expectedPreviousSequence;
  for (let index = 0; index < events.length; index += 1) {
    const row = events[index];
    if (!row || row.streamFingerprint !== streamFingerprint ||
        !Number.isSafeInteger(row.sequence) || row.sequence !== sequence + 1 ||
        row.previousHash !== previousHash || !HASH.test(row.eventHash) ||
        !validEventPayload(row.payload)) return invalid('AUDIT_CHAIN_STRUCTURE_INVALID', index);
    const calculated = createHash('sha256')
      .update(previousHash + '\n' + canonical(row.payload))
      .digest('hex');
    if (calculated !== row.eventHash) return invalid('AUDIT_CHAIN_HASH_MISMATCH', index);
    previousHash = row.eventHash;
    sequence = row.sequence;
  }
  return Object.freeze({
    valid: true,
    reason: null,
    index: null,
    streamFingerprint,
    lastSequence: sequence,
    lastHash: previousHash,
    verifiedCount: events.length
  });
}

export function createIdentityAuditExportManifest({
  streamFingerprint,
  firstSequence,
  lastSequence,
  firstPreviousHash,
  lastHash,
  exportedAt
} = {}) {
  if (typeof streamFingerprint !== 'string' || !HASH.test(streamFingerprint)) throw new TypeError('Audit stream fingerprint is invalid.');
  if (!Number.isSafeInteger(firstSequence) || firstSequence < 1 ||
      !Number.isSafeInteger(lastSequence) || lastSequence < firstSequence) {
    throw new RangeError('Audit export sequence range is invalid.');
  }
  if (!HASH.test(firstPreviousHash) || !HASH.test(lastHash)) throw new TypeError('Audit export hash checkpoint is invalid.');
  if (!Number.isSafeInteger(exportedAt) || exportedAt < 0) throw new TypeError('Audit export time is invalid.');
  const manifest = {
    schema: 1,
    algorithm: 'SHA-256',
    streamFingerprint,
    firstSequence,
    lastSequence,
    firstPreviousHash,
    lastHash,
    exportedAt
  };
  const manifestHash = createHash('sha256').update(canonical(manifest)).digest('hex');
  return Object.freeze({ ...manifest, manifestHash });
}

export function verifyIdentityAuditExportManifest(manifest) {
  if (!manifest || manifest.schema !== 1 || manifest.algorithm !== 'SHA-256' ||
      typeof manifest.streamFingerprint !== 'string' || !HASH.test(manifest.streamFingerprint) ||
      !Number.isSafeInteger(manifest.firstSequence) || manifest.firstSequence < 1 ||
      !Number.isSafeInteger(manifest.lastSequence) || manifest.lastSequence < manifest.firstSequence ||
      !HASH.test(manifest.firstPreviousHash) || !HASH.test(manifest.lastHash) ||
      !Number.isSafeInteger(manifest.exportedAt) || manifest.exportedAt < 0 ||
      !HASH.test(manifest.manifestHash)) return false;
  const { manifestHash, ...payload } = manifest;
  return createHash('sha256').update(canonical(payload)).digest('hex') === manifestHash;
}
