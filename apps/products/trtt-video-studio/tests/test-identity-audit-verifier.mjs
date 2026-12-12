import test from 'node:test';
import assert from 'node:assert/strict';
import { createIdentityAuditLog, createMemoryIdentityAuditRepository } from '../prototype/identity-audit-log.mjs';
import {
  verifyIdentityAuditChainPage,
  createIdentityAuditExportManifest,
  verifyIdentityAuditExportManifest
} from '../prototype/identity-audit-verifier.mjs';

const key = Buffer.alloc(32, 4);
const issuer = 'https://identity.trttvoyage.test';

async function fixture(count = 3) {
  const repository = createMemoryIdentityAuditRepository();
  const audit = createIdentityAuditLog({
    repository, fingerprintKey: key, clock: () => 1_800_000_000_000
  });
  let first;
  for (let index = 0; index < count; index += 1) {
    const event = await audit.record({
      eventType: index % 2 ? 'session_created' : 'login_succeeded',
      outcome: 'success',
      issuer,
      subject: 'account-a',
      accountId: 'account-a',
      requestId: 'request-' + index,
      metadata: { authMethod: 'PASSWORD' }
    });
    first ??= event;
  }
  const rows = await repository.listEvents({
    streamFingerprint: first.streamFingerprint, limit: 500
  });
  return { repository, audit, first, rows };
}

test('audit verifier accepts a complete unmodified stream', async () => {
  const f = await fixture();
  const result = verifyIdentityAuditChainPage({
    events: f.rows, streamFingerprint: f.first.streamFingerprint
  });
  assert.equal(result.valid, true);
  assert.equal(result.verifiedCount, 3);
  assert.equal(result.lastSequence, 3);
  assert.equal(result.lastHash, f.rows[2].eventHash);
});

test('audit verifier accepts sequential pages using persisted hash checkpoints', async () => {
  const f = await fixture(4);
  const firstPage = f.rows.slice(0, 2);
  const first = verifyIdentityAuditChainPage({
    events: firstPage, streamFingerprint: f.first.streamFingerprint
  });
  assert.equal(first.valid, true);
  const second = verifyIdentityAuditChainPage({
    events: f.rows.slice(2),
    streamFingerprint: f.first.streamFingerprint,
    expectedPreviousHash: first.lastHash,
    expectedPreviousSequence: first.lastSequence
  });
  assert.equal(second.valid, true);
  assert.equal(second.lastSequence, 4);
});

test('audit verifier rejects an event from a different stream', async () => {
  const f = await fixture();
  const result = verifyIdentityAuditChainPage({
    events: f.rows,
    streamFingerprint: 'f'.repeat(64)
  });
  assert.deepEqual(result, {
    valid: false, reason: 'AUDIT_CHAIN_STRUCTURE_INVALID', index: 0
  });
});

test('audit verifier rejects sequence gaps, duplicates and out-of-order rows', async () => {
  const f = await fixture(3);
  for (const events of [
    [f.rows[1]],
    [f.rows[0], f.rows[0]],
    [f.rows[1], f.rows[0]]
  ]) {
    const result = verifyIdentityAuditChainPage({
      events, streamFingerprint: f.first.streamFingerprint
    });
    assert.equal(result.valid, false);
    assert.equal(result.reason, 'AUDIT_CHAIN_STRUCTURE_INVALID');
  }
});

test('audit verifier rejects a broken previous-hash link', async () => {
  const f = await fixture();
  const tampered = f.rows.map(row => ({ ...row }));
  tampered[1].previousHash = 'f'.repeat(64);
  const result = verifyIdentityAuditChainPage({
    events: tampered, streamFingerprint: f.first.streamFingerprint
  });
  assert.equal(result.valid, false);
  assert.equal(result.index, 1);
});

test('audit verifier rejects a modified payload even when the previous hash remains unchanged', async () => {
  const f = await fixture();
  const tampered = f.rows.map(row => ({ ...row }));
  tampered[1].payload = { ...tampered[1].payload, outcome: 'failure' };
  const result = verifyIdentityAuditChainPage({
    events: tampered, streamFingerprint: f.first.streamFingerprint
  });
  assert.equal(result.valid, false);
  assert.equal(result.reason, 'AUDIT_CHAIN_HASH_MISMATCH');
  assert.equal(result.index, 1);
});

test('audit verifier rejects an event hash mutation', async () => {
  const f = await fixture();
  const tampered = f.rows.map(row => ({ ...row }));
  tampered[0].eventHash = 'e'.repeat(64);
  const result = verifyIdentityAuditChainPage({
    events: tampered, streamFingerprint: f.first.streamFingerprint
  });
  assert.equal(result.valid, false);
  assert.equal(result.reason, 'AUDIT_CHAIN_HASH_MISMATCH');
});

test('audit verifier rejects malformed payload structure', async () => {
  const f = await fixture();
  const tampered = f.rows.map(row => ({ ...row }));
  tampered[0].payload = { ...tampered[0].payload, actorFingerprint: 'not-a-hash' };
  const result = verifyIdentityAuditChainPage({
    events: tampered, streamFingerprint: f.first.streamFingerprint
  });
  assert.equal(result.valid, false);
  assert.equal(result.reason, 'AUDIT_CHAIN_STRUCTURE_INVALID');
});

test('audit verifier rejects invalid stream hash and checkpoint inputs', () => {
  assert.throws(() => verifyIdentityAuditChainPage({ streamFingerprint: 'bad', events: [] }), /fingerprint/);
  assert.throws(() => verifyIdentityAuditChainPage({
    streamFingerprint: 'a'.repeat(64), expectedPreviousHash: 'bad', events: []
  }), /Previous audit hash/);
  assert.throws(() => verifyIdentityAuditChainPage({
    streamFingerprint: 'a'.repeat(64), expectedPreviousSequence: -1, events: []
  }), /sequence/);
  assert.throws(() => verifyIdentityAuditChainPage({
    streamFingerprint: 'a'.repeat(64), events: 'not-an-array'
  }), /0..500/);
});

test('audit verifier rejects pages larger than the maximum page size', () => {
  assert.throws(() => verifyIdentityAuditChainPage({
    streamFingerprint: 'a'.repeat(64), events: Array.from({ length: 501 }, () => ({}))
  }), /0..500/);
});

test('audit verifier accepts an empty page without changing checkpoint', () => {
  const result = verifyIdentityAuditChainPage({
    streamFingerprint: 'a'.repeat(64),
    expectedPreviousHash: 'b'.repeat(64),
    expectedPreviousSequence: 10,
    events: []
  });
  assert.equal(result.valid, true);
  assert.equal(result.lastHash, 'b'.repeat(64));
  assert.equal(result.lastSequence, 10);
  assert.equal(result.verifiedCount, 0);
});

test('audit export manifest is deterministic and self-verifying', () => {
  const manifest = createIdentityAuditExportManifest({
    streamFingerprint: 'a'.repeat(64),
    firstSequence: 1,
    lastSequence: 10,
    firstPreviousHash: '0'.repeat(64),
    lastHash: 'b'.repeat(64),
    exportedAt: 1_800_000_000
  });
  assert.equal(verifyIdentityAuditExportManifest(manifest), true);
  assert.equal(manifest.algorithm, 'SHA-256');
  assert.equal(manifest.schema, 1);
});

test('audit export manifest rejects malformed sequence and digest inputs', () => {
  assert.throws(() => createIdentityAuditExportManifest({
    streamFingerprint: 'bad', firstSequence: 1, lastSequence: 1,
    firstPreviousHash: '0'.repeat(64), lastHash: 'b'.repeat(64), exportedAt: 1
  }), /fingerprint/);
  assert.throws(() => createIdentityAuditExportManifest({
    streamFingerprint: 'a'.repeat(64), firstSequence: 2, lastSequence: 1,
    firstPreviousHash: '0'.repeat(64), lastHash: 'b'.repeat(64), exportedAt: 1
  }), /sequence range/);
  assert.throws(() => createIdentityAuditExportManifest({
    streamFingerprint: 'a'.repeat(64), firstSequence: 1, lastSequence: 1,
    firstPreviousHash: 'bad', lastHash: 'b'.repeat(64), exportedAt: 1
  }), /hash checkpoint/);
});

test('audit export manifest verification detects tampering and missing fields', () => {
  const manifest = createIdentityAuditExportManifest({
    streamFingerprint: 'a'.repeat(64), firstSequence: 1, lastSequence: 2,
    firstPreviousHash: '0'.repeat(64), lastHash: 'b'.repeat(64), exportedAt: 100
  });
  assert.equal(verifyIdentityAuditExportManifest({ ...manifest, lastSequence: 3 }), false);
  assert.equal(verifyIdentityAuditExportManifest({ ...manifest, manifestHash: 'bad' }), false);
  assert.equal(verifyIdentityAuditExportManifest(null), false);
});

test('audit verifier confirms the in-memory audit adapter exposes PostgreSQL-compatible page shape', async () => {
  const f = await fixture(2);
  for (const row of f.rows) {
    assert.equal(typeof row.streamFingerprint, 'string');
    assert.equal(typeof row.payload, 'object');
    assert.equal(typeof row.previousHash, 'string');
    assert.equal(typeof row.eventHash, 'string');
  }
  const result = verifyIdentityAuditChainPage({
    events: f.rows, streamFingerprint: f.first.streamFingerprint
  });
  assert.equal(result.valid, true);
});
