import { verifyIdentityAuditChainPage } from './identity-audit-verifier.mjs';

const HASH = /^[a-f0-9]{64}$/;

function requiredAdapter(repository) {
  if (!repository || typeof repository.listEvents !== 'function') {
    throw new TypeError('Audit integrity repository must implement listEvents().');
  }
  return repository;
}

/**
 * Read-only paginated integrity monitor for pseudonymous identity audit logs.
 * It never repairs, rewrites or deletes events. A mismatch emits a bounded
 * alert record and stops verification for that stream.
 */
export function createIdentityAuditIntegrityMonitor({
  repository,
  onAlert,
  pageSize = 200,
  maxPages = 1000
} = {}) {
  requiredAdapter(repository);
  if (typeof onAlert !== 'function') throw new TypeError('An audit-integrity alert adapter is required.');
  if (!Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 500) throw new RangeError('Audit page size must be 1..500.');
  if (!Number.isSafeInteger(maxPages) || maxPages < 1 || maxPages > 10000) throw new RangeError('Audit page ceiling must be 1..10000.');

  async function checkStream({
    streamFingerprint,
    expectedPreviousHash = '0'.repeat(64),
    expectedPreviousSequence = 0
  } = {}) {
    if (typeof streamFingerprint !== 'string' || !HASH.test(streamFingerprint)) {
      throw new TypeError('Audit stream fingerprint is invalid.');
    }
    if (!HASH.test(expectedPreviousHash)) throw new TypeError('Audit checkpoint hash is invalid.');
    if (!Number.isSafeInteger(expectedPreviousSequence) || expectedPreviousSequence < 0) {
      throw new TypeError('Audit checkpoint sequence is invalid.');
    }
    let previousHash = expectedPreviousHash;
    let previousSequence = expectedPreviousSequence;
    let verifiedEvents = 0;
    for (let pageNumber = 0; pageNumber < maxPages; pageNumber += 1) {
      const events = await repository.listEvents({
        streamFingerprint,
        afterSequence: previousSequence,
        limit: pageSize
      });
      if (!Array.isArray(events) || events.length > pageSize) {
        throw new Error('Audit repository returned an invalid page.');
      }
      if (events.length === 0) {
        return Object.freeze({
          valid: true,
          streamFingerprint,
          verifiedEvents,
          lastSequence: previousSequence,
          lastHash: previousHash,
          pages: pageNumber
        });
      }
      const result = verifyIdentityAuditChainPage({
        events,
        streamFingerprint,
        expectedPreviousHash: previousHash,
        expectedPreviousSequence: previousSequence
      });
      if (!result.valid) {
        const alert = Object.freeze({
          type: 'IDENTITY_AUDIT_INTEGRITY_FAILURE',
          streamFingerprint,
          reason: result.reason,
          eventIndex: result.index,
          expectedSequence: previousSequence + (result.index ?? 0) + 1,
          verifiedEvents,
          pages: pageNumber + 1
        });
        await onAlert(alert);
        return Object.freeze({
          valid: false,
          streamFingerprint,
          reason: result.reason,
          eventIndex: result.index,
          verifiedEvents,
          lastSequence: previousSequence,
          lastHash: previousHash,
          pages: pageNumber + 1
        });
      }
      if (result.verifiedCount === 0 || result.lastSequence <= previousSequence) {
        throw new Error('Audit repository pagination did not advance.');
      }
      verifiedEvents += result.verifiedCount;
      previousSequence = result.lastSequence;
      previousHash = result.lastHash;
      if (events.length < pageSize) {
        return Object.freeze({
          valid: true,
          streamFingerprint,
          verifiedEvents,
          lastSequence: previousSequence,
          lastHash: previousHash,
          pages: pageNumber + 1
        });
      }
    }
    const alert = Object.freeze({
      type: 'IDENTITY_AUDIT_INTEGRITY_SCAN_LIMIT',
      streamFingerprint,
      reason: 'MAX_PAGES_REACHED',
      verifiedEvents,
      pages: maxPages
    });
    await onAlert(alert);
    return Object.freeze({
      valid: false,
      streamFingerprint,
      reason: 'MAX_PAGES_REACHED',
      verifiedEvents,
      lastSequence: previousSequence,
      lastHash: previousHash,
      pages: maxPages
    });
  }

  return Object.freeze({ checkStream });
}
