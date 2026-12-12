import { createHash } from 'node:crypto';

const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const PURPOSES = new Set(['verification', 'password_reset']);

function requiredAdapter(value, methods, label) {
  if (!value || methods.some(method => typeof value[method] !== 'function')) {
    throw new TypeError(label + ' adapter is incomplete.');
  }
  return value;
}

function safeEpoch(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) throw new TypeError(label + ' must be a non-negative safe integer.');
  return value;
}

function messageContext(accountId, purpose) {
  return Object.freeze({ product: 'trtt-video-studio', accountId, purpose, schema: 1 });
}

function validateMessage(input, purpose) {
  if (!input || !input.account || typeof input.account.id !== 'string' ||
      typeof input.account.email !== 'string' || !input.account.email ||
      input.account.email.length > 254 || typeof input.token !== 'string' ||
      !TOKEN.test(input.token)) {
    throw new TypeError('Identity outbox message is malformed.');
  }
  const expiresAt = safeEpoch(input.expiresAt, 'Message expiry');
  return {
    accountId: input.account.id,
    email: input.account.email,
    token: input.token,
    expiresAt,
    purpose
  };
}

function tokenDigest(token) {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

/**
 * Durable, encrypted email outbox adapter for the T14 identity mailer port.
 *
 * The outbox stores only an authenticated-encryption envelope. Deployments
 * must inject a KMS-backed encryptor with key rotation and context binding.
 * This module does not select a cipher, hold key material or send email.
 */
export function createIdentityOutboxMailer({ repository, encryptor, clock = () => Date.now() } = {}) {
  requiredAdapter(repository, ['enqueueMessage'], 'Identity outbox repository');
  requiredAdapter(encryptor, ['seal'], 'Identity outbox encryptor');
  if (typeof clock !== 'function') throw new TypeError('Outbox clock must be a function.');

  async function enqueue(input, purpose) {
    const message = validateMessage(input, purpose);
    const now = Math.floor(safeEpoch(clock(), 'Clock value') / 1000);
    const context = messageContext(message.accountId, purpose);
    const envelope = await encryptor.seal({
      plaintext: JSON.stringify(message),
      context
    });
    if (!envelope || typeof envelope.keyId !== 'string' || !envelope.keyId ||
        typeof envelope.ciphertext !== 'string' || !envelope.ciphertext) {
      throw new Error('Encryptor returned an invalid authenticated envelope.');
    }
    await repository.enqueueMessage({
      accountId: message.accountId,
      purpose,
      tokenHash: tokenDigest(message.token),
      keyId: envelope.keyId,
      ciphertext: envelope.ciphertext,
      createdAt: now,
      availableAt: now,
      attempts: 0
    });
  }

  return Object.freeze({
    sendVerification(input) { return enqueue(input, 'verification'); },
    sendPasswordReset(input) { return enqueue(input, 'password_reset'); }
  });
}

/**
 * Bounded worker for encrypted identity outbox messages.
 *
 * Repository claims must use row locks/leases (for PostgreSQL, SKIP LOCKED)
 * and all state transitions must compare the exact lease token. Delivery
 * adapters should themselves support idempotency where the provider allows it.
 */
export function createIdentityOutboxWorker({
  repository,
  encryptor,
  delivery,
  clock = () => Date.now(),
  batchSize = 20,
  leaseSeconds = 90,
  maxAttempts = 8,
  backoffBaseSeconds = 30,
  backoffMaxSeconds = 3600
} = {}) {
  requiredAdapter(repository, ['claimMessages', 'markDelivered', 'rescheduleMessage', 'markDeadLetter'], 'Identity outbox repository');
  requiredAdapter(encryptor, ['open'], 'Identity outbox encryptor');
  requiredAdapter(delivery, ['sendVerification', 'sendPasswordReset'], 'Identity delivery adapter');
  if (typeof clock !== 'function') throw new TypeError('Outbox clock must be a function.');
  if (!Number.isSafeInteger(batchSize) || batchSize < 1 || batchSize > 100) throw new RangeError('batchSize must be between 1 and 100.');
  if (!Number.isSafeInteger(leaseSeconds) || leaseSeconds < 15 || leaseSeconds > 900) throw new RangeError('leaseSeconds must be between 15 and 900.');
  if (!Number.isSafeInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 20) throw new RangeError('maxAttempts must be between 1 and 20.');
  if (!Number.isSafeInteger(backoffBaseSeconds) || backoffBaseSeconds < 1 ||
      !Number.isSafeInteger(backoffMaxSeconds) || backoffMaxSeconds < backoffBaseSeconds) {
    throw new RangeError('Outbox retry backoff bounds are invalid.');
  }

  function nowSeconds() {
    return Math.floor(safeEpoch(clock(), 'Clock value') / 1000);
  }

  function retryDelay(attempt) {
    const exponent = Math.min(Math.max(0, attempt - 1), 20);
    return Math.min(backoffMaxSeconds, backoffBaseSeconds * (2 ** exponent));
  }

  async function process(row, now) {
    if (!row || typeof row.id !== 'string' || typeof row.accountId !== 'string' ||
        !PURPOSES.has(row.purpose) || typeof row.keyId !== 'string' ||
        typeof row.ciphertext !== 'string' || typeof row.leaseToken !== 'string' ||
        !Number.isSafeInteger(row.attempts) || row.attempts < 1) {
      throw new Error('Outbox repository returned a malformed leased message.');
    }
    const context = messageContext(row.accountId, row.purpose);
    try {
      const opened = await encryptor.open({
        ciphertext: row.ciphertext,
        keyId: row.keyId,
        context
      });
      if (!opened || typeof opened.plaintext !== 'string') throw new Error('Encrypted outbox payload could not be opened.');
      const payload = JSON.parse(opened.plaintext);
      if (payload.accountId !== row.accountId || payload.purpose !== row.purpose ||
          typeof payload.email !== 'string' || typeof payload.token !== 'string' ||
          !TOKEN.test(payload.token) || !Number.isSafeInteger(payload.expiresAt)) {
        throw new Error('Decrypted outbox payload does not match its authenticated context.');
      }
      const method = row.purpose === 'verification' ? 'sendVerification' : 'sendPasswordReset';
      await delivery[method]({
        account: { id: payload.accountId, email: payload.email },
        token: payload.token,
        expiresAt: payload.expiresAt,
        idempotencyKey: row.id
      });
      await repository.markDelivered({ id: row.id, leaseToken: row.leaseToken, deliveredAt: now });
      return 'delivered';
    } catch (error) {
      const code = typeof error?.code === 'string' && /^[A-Z0-9_]{1,64}$/.test(error.code)
        ? error.code : 'DELIVERY_FAILED';
      if (row.attempts >= maxAttempts) {
        await repository.markDeadLetter({
          id: row.id,
          leaseToken: row.leaseToken,
          failedAt: now,
          errorCode: code
        });
        return 'dead_letter';
      }
      await repository.rescheduleMessage({
        id: row.id,
        leaseToken: row.leaseToken,
        availableAt: now + retryDelay(row.attempts),
        errorCode: code
      });
      return 'retry';
    }
  }

  async function runOnce() {
    const now = nowSeconds();
    const rows = await repository.claimMessages({
      now,
      limit: batchSize,
      leaseUntil: now + leaseSeconds
    });
    if (!Array.isArray(rows) || rows.length > batchSize) {
      throw new Error('Outbox repository returned an invalid claim batch.');
    }
    const counts = { claimed: rows.length, delivered: 0, retry: 0, deadLetter: 0 };
    for (const row of rows) {
      const outcome = await process(row, now);
      if (outcome === 'delivered') counts.delivered += 1;
      else if (outcome === 'retry') counts.retry += 1;
      else counts.deadLetter += 1;
    }
    return Object.freeze(counts);
  }

  return Object.freeze({ runOnce });
}
