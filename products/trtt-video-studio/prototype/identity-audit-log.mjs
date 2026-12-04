import { createHash, createHmac, randomUUID } from 'node:crypto';

export const IDENTITY_AUDIT_EVENT_TYPES = Object.freeze([
  'account_registered', 'account_registration_rejected', 'login_succeeded',
  'login_failed', 'email_verification_requested', 'email_verification_succeeded',
  'password_reset_requested', 'password_reset_completed', 'password_changed',
  'account_suspended', 'account_reactivated', 'account_deactivated',
  'session_created', 'session_rotated', 'session_revoked',
  'sessions_revoked_all', 'rate_limit_triggered', 'authentication_denied',
  'identity_configuration_changed'
]);

const EVENT_TYPES = new Set(IDENTITY_AUDIT_EVENT_TYPES);
const OUTCOMES = new Set(['success', 'failure', 'denied', 'accepted', 'rejected']);
const METADATA_KEYS = new Set([
  'reasonCode', 'failureCode', 'authMethod', 'challengePurpose',
  'sessionCount', 'statusBefore', 'statusAfter', 'policyId',
  'providerCode', 'resourceType', 'factorType', 'credentialVersion'
]);
const SAFE_CODE = /^[A-Z0-9_]{1,64}$/;
const HASH = /^[a-f0-9]{64}$/;
const ZERO_HASH = '0'.repeat(64);

function requiredText(value, label, maximum) {
  if (typeof value !== 'string' || value.length < 1 || value.length > maximum || value.trim() !== value) {
    throw new TypeError(label + ' is invalid.');
  }
  return value;
}

function safeEpoch(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw new TypeError('Audit timestamp must be a non-negative safe integer.');
  return value;
}

function digest(key, value) {
  return createHmac('sha256', key).update(value, 'utf8').digest('hex');
}

function canonical(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
}

function normalizeMetadata(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Audit metadata must be an object.');
  const output = Object.create(null);
  for (const [key, value] of Object.entries(input)) {
    if (!METADATA_KEYS.has(key)) throw new TypeError('Audit metadata key is not allowlisted: ' + key);
    if (typeof value === 'string') {
      if (value.length > 64 || !SAFE_CODE.test(value)) throw new TypeError('Audit metadata codes must be short uppercase identifiers.');
      output[key] = value;
    } else if (Number.isSafeInteger(value) && value >= 0) {
      output[key] = value;
    } else {
      throw new TypeError('Audit metadata values must be safe codes or non-negative integers.');
    }
  }
  return Object.freeze(output);
}

function normalizeEvent(input, key, now) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Audit event is required.');
  if (!EVENT_TYPES.has(input.eventType)) throw new TypeError('Unsupported identity audit event type.');
  if (!OUTCOMES.has(input.outcome)) throw new TypeError('Unsupported identity audit outcome.');
  const issuer = requiredText(input.issuer, 'Issuer', 512);
  const subject = requiredText(input.subject, 'Subject', 512);
  const accountId = input.accountId == null ? null : requiredText(input.accountId, 'Account id', 128);
  const requestId = input.requestId == null ? null : requiredText(input.requestId, 'Request id', 128);
  if (requestId !== null && !/^[A-Za-z0-9._:-]{1,128}$/.test(requestId)) throw new TypeError('Request id is invalid.');
  const ip = input.ip == null ? null : requiredText(input.ip, 'IP address', 128);
  const userAgent = input.userAgent == null ? null : requiredText(input.userAgent, 'User agent', 1024);
  const occurredAt = input.occurredAt === undefined ? now : safeEpoch(input.occurredAt);
  return Object.freeze({
    id: randomUUID(),
    eventType: input.eventType,
    outcome: input.outcome,
    occurredAt,
    actorFingerprint: digest(key, 'actor\0' + issuer + '\0' + subject),
    accountFingerprint: accountId ? digest(key, 'account\0' + accountId) : null,
    requestId,
    ipFingerprint: ip ? digest(key, 'ip\0' + ip) : null,
    userAgentFingerprint: userAgent ? digest(key, 'ua\0' + userAgent) : null,
    metadata: normalizeMetadata(input.metadata)
  });
}

/**
 * Append-only, pseudonymous identity audit log with per-stream hash chaining.
 * Raw emails, passwords, bearer tokens, IPs, user agents and provider payloads
 * are never persisted. The HMAC key is a dedicated audit pseudonymization key.
 */
export function createIdentityAuditLog({ repository, fingerprintKey, clock = () => Date.now() } = {}) {
  if (!repository || typeof repository.appendEvent !== 'function') throw new TypeError('Audit repository must implement appendEvent().');
  if (!(fingerprintKey instanceof Uint8Array) || fingerprintKey.byteLength < 32) throw new TypeError('A dedicated 256-bit audit fingerprint key is required.');
  if (typeof clock !== 'function') throw new TypeError('Audit clock must be a function.');
  const key = Buffer.from(fingerprintKey);

  async function record(input) {
    const event = normalizeEvent(input, key, safeEpoch(clock()));
    const persisted = await repository.appendEvent(event);
    if (!persisted || persisted.id !== event.id || !HASH.test(persisted.eventHash) ||
        !HASH.test(persisted.previousHash) || !Number.isSafeInteger(persisted.sequence) || persisted.sequence < 1) {
      throw new Error('Audit repository returned an invalid append result.');
    }
    return Object.freeze({
      id: persisted.id,
      streamFingerprint: event.accountFingerprint ?? event.actorFingerprint,
      eventType: event.eventType,
      occurredAt: event.occurredAt,
      sequence: persisted.sequence,
      eventHash: persisted.eventHash,
      previousHash: persisted.previousHash
    });
  }

  return Object.freeze({ record });
}

/**
 * In-memory append-only reference adapter for tests only.
 * A production deployment must use PostgreSQL and restrict UPDATE/DELETE.
 */
export function createMemoryIdentityAuditRepository() {
  const streams = new Map();
  return Object.freeze({
    async appendEvent(event) {
      const stream = event.accountFingerprint ?? event.actorFingerprint;
      const rows = streams.get(stream) ?? [];
      const previousHash = rows.at(-1)?.eventHash ?? ZERO_HASH;
      const sequence = rows.length + 1;
      const eventHash = createHash('sha256').update(previousHash + '\n' + canonical(event)).digest('hex');
      const stored = Object.freeze({
        ...structuredClone(event),
        sequence,
        previousHash,
        eventHash
      });
      streams.set(stream, [...rows, stored]);
      return Object.freeze({ id: stored.id, sequence, previousHash, eventHash });
    },
    async listEvents({ streamFingerprint, afterSequence = 0, limit = 100 } = {}) {
      if (typeof streamFingerprint !== 'string' || !HASH.test(streamFingerprint)) throw new TypeError('Stream fingerprint is invalid.');
      if (!Number.isSafeInteger(afterSequence) || afterSequence < 0 ||
          !Number.isSafeInteger(limit) || limit < 1 || limit > 500) throw new RangeError('Audit page bounds are invalid.');
      return Object.freeze((streams.get(streamFingerprint) ?? [])
        .filter(row => row.sequence > afterSequence).slice(0, limit).map(row => {
          const { sequence, previousHash, eventHash, ...payload } = row;
          return Object.freeze({
            id: payload.id,
            streamFingerprint,
            sequence,
            eventType: payload.eventType,
            occurredAt: payload.occurredAt,
            payload: Object.freeze(structuredClone(payload)),
            previousHash,
            eventHash
          });
        }));
    },
    async verifyStream(streamFingerprint) {
      const rows = streams.get(streamFingerprint) ?? [];
      let previousHash = ZERO_HASH;
      for (let index = 0; index < rows.length; index += 1) {
        const row = rows[index];
        const { sequence, previousHash: storedPrevious, eventHash, ...event } = row;
        const expected = createHash('sha256').update(previousHash + '\n' + canonical(event)).digest('hex');
        if (sequence !== index + 1 || storedPrevious !== previousHash || eventHash !== expected) return false;
        previousHash = eventHash;
      }
      return true;
    }
  });
}
