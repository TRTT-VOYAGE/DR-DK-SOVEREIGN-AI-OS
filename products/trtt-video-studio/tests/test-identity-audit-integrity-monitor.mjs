import test from 'node:test';
import assert from 'node:assert/strict';
import { createIdentityAuditLog, createMemoryIdentityAuditRepository } from '../prototype/identity-audit-log.mjs';
import { createIdentityAuditIntegrityMonitor } from '../prototype/identity-audit-integrity-monitor.mjs';

const key = Buffer.alloc(32, 6);
const issuer = 'https://identity.trttvoyage.test';

async function seededRepository(count = 5) {
  const repository = createMemoryIdentityAuditRepository();
  const audit = createIdentityAuditLog({ repository, fingerprintKey: key, clock: () => 1_800_000_000_000 });
  let streamFingerprint;
  for (let index = 0; index < count; index += 1) {
    const row = await audit.record({
      eventType: 'login_succeeded', outcome: 'success',
      issuer, subject: 'account-1', accountId: 'account-1',
      requestId: 'req-' + index, metadata: { authMethod: 'PASSWORD' }
    });
    streamFingerprint = row.streamFingerprint;
  }
  return { repository, streamFingerprint };
}

test('audit integrity monitor requires repository, alert adapter and bounded page settings', () => {
  assert.throws(() => createIdentityAuditIntegrityMonitor(), /repository/);
  assert.throws(() => createIdentityAuditIntegrityMonitor({
    repository: { listEvents() {} }
  }), /alert adapter/);
  assert.throws(() => createIdentityAuditIntegrityMonitor({
    repository: { listEvents() {} }, onAlert() {}, pageSize: 501
  }), /page size/);
  assert.throws(() => createIdentityAuditIntegrityMonitor({
    repository: { listEvents() {} }, onAlert() {}, maxPages: 0
  }), /page ceiling/);
});

test('audit integrity monitor verifies all pages and returns the final checkpoint', async () => {
  const f = await seededRepository(5);
  const alerts = [];
  const monitor = createIdentityAuditIntegrityMonitor({
    repository: f.repository, onAlert: async alert => alerts.push(alert), pageSize: 2
  });
  const result = await monitor.checkStream({ streamFingerprint: f.streamFingerprint });
  assert.equal(result.valid, true);
  assert.equal(result.verifiedEvents, 5);
  assert.equal(result.lastSequence, 5);
  assert.equal(result.pages, 3);
  assert.equal(alerts.length, 0);
});

test('audit integrity monitor supports a persisted checkpoint and verifies only later events', async () => {
  const f = await seededRepository(4);
  const all = await f.repository.listEvents({ streamFingerprint: f.streamFingerprint, limit: 10 });
  const monitor = createIdentityAuditIntegrityMonitor({
    repository: f.repository, onAlert: async () => {}, pageSize: 2
  });
  const result = await monitor.checkStream({
    streamFingerprint: f.streamFingerprint,
    expectedPreviousHash: all[1].eventHash,
    expectedPreviousSequence: 2
  });
  assert.equal(result.valid, true);
  assert.equal(result.verifiedEvents, 2);
  assert.equal(result.lastSequence, 4);
});

test('audit integrity monitor emits one bounded alert and stops at first corrupted page', async () => {
  const f = await seededRepository(4);
  const original = f.repository.listEvents.bind(f.repository);
  const alerts = [];
  const tamperedRepository = { async listEvents(input) {
    const rows = await original(input);
    return rows.map((row, index) => input.afterSequence === 0 && index === 1
      ? { ...row, eventHash: 'f'.repeat(64) }
      : row);
  } };
  const monitor = createIdentityAuditIntegrityMonitor({
    repository: tamperedRepository, onAlert: async alert => alerts.push(alert), pageSize: 4
  });
  const result = await monitor.checkStream({ streamFingerprint: f.streamFingerprint });
  assert.equal(result.valid, false);
  assert.equal(result.reason, 'AUDIT_CHAIN_HASH_MISMATCH');
  assert.equal(result.eventIndex, 1);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].type, 'IDENTITY_AUDIT_INTEGRITY_FAILURE');
  assert.equal(Object.hasOwn(alerts[0], 'email'), false);
});

test('audit integrity monitor alerts on malformed repository page', async () => {
  const alerts = [];
  const monitor = createIdentityAuditIntegrityMonitor({
    repository: { async listEvents() { return 'not-an-array'; } },
    onAlert: async alert => alerts.push(alert)
  });
  await assert.rejects(monitor.checkStream({ streamFingerprint: 'a'.repeat(64) }), /invalid page/);
  assert.equal(alerts.length, 0);
});

test('audit integrity monitor alerts when scan page ceiling is reached', async () => {
  const f = await seededRepository(10);
  const alerts = [];
  const monitor = createIdentityAuditIntegrityMonitor({
    repository: f.repository,
    onAlert: async alert => alerts.push(alert),
    pageSize: 1,
    maxPages: 2
  });
  const result = await monitor.checkStream({ streamFingerprint: f.streamFingerprint });
  assert.equal(result.valid, false);
  assert.equal(result.reason, 'MAX_PAGES_REACHED');
  assert.equal(alerts[0].type, 'IDENTITY_AUDIT_INTEGRITY_SCAN_LIMIT');
});

test('audit integrity monitor validates stream and checkpoint before reading', async () => {
  let reads = 0;
  const monitor = createIdentityAuditIntegrityMonitor({
    repository: { async listEvents() { reads += 1; return []; } },
    onAlert: async () => {}
  });
  await assert.rejects(monitor.checkStream({ streamFingerprint: 'bad' }), /fingerprint/);
  await assert.rejects(monitor.checkStream({
    streamFingerprint: 'a'.repeat(64), expectedPreviousHash: 'bad'
  }), /checkpoint hash/);
  await assert.rejects(monitor.checkStream({
    streamFingerprint: 'a'.repeat(64), expectedPreviousSequence: -1
  }), /checkpoint sequence/);
  assert.equal(reads, 0);
});

test('audit integrity monitor handles empty streams without raising an alert', async () => {
  const alerts = [];
  const monitor = createIdentityAuditIntegrityMonitor({
    repository: { async listEvents() { return []; } },
    onAlert: async alert => alerts.push(alert)
  });
  const result = await monitor.checkStream({ streamFingerprint: 'a'.repeat(64) });
  assert.equal(result.valid, true);
  assert.equal(result.verifiedEvents, 0);
  assert.equal(result.lastSequence, 0);
  assert.equal(result.pages, 0);
  assert.equal(alerts.length, 0);
});
