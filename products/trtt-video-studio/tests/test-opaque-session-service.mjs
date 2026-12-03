import test from 'node:test';
import assert from 'node:assert/strict';
import { createOpaqueSessionService } from '../prototype/opaque-session-service.mjs';

function fixture({ ttlSeconds = 3600, startMs = 1_800_000_000_000 } = {}) {
  let now = startMs;
  let nextId = 0;
  const rows = new Map();
  const repository = {
    async insertSession(input) {
      const row = { ...structuredClone(input), id: 'session-' + (++nextId), lastSeenAt: null };
      rows.set(row.tokenHash, row);
      return structuredClone(row);
    },
    async findActiveSessionByTokenHash({ tokenHash, now }) {
      const row = rows.get(tokenHash);
      return row && row.revokedAt == null && row.expiresAt > now ? structuredClone(row) : null;
    },
    async touchSession({ sessionId, lastSeenAt }) {
      for (const row of rows.values()) if (row.id === sessionId) row.lastSeenAt = lastSeenAt;
    },
    async revokeSession({ tokenHash, revokedAt }) {
      const row = rows.get(tokenHash);
      if (!row || row.revokedAt != null) return false;
      row.revokedAt = revokedAt;
      return true;
    },
    async consumeAndRotateSession({ oldTokenHash, newTokenHash, now, expiresAt }) {
      const old = rows.get(oldTokenHash);
      if (!old || old.revokedAt != null || old.expiresAt <= now) return { consumed: false };
      old.revokedAt = now;
      const row = { ...old, id: 'session-' + (++nextId), tokenHash: newTokenHash, createdAt: now, expiresAt, revokedAt: null, lastSeenAt: null };
      rows.set(newTokenHash, row);
      return { consumed: true, session: structuredClone(row) };
    }
  };
  return { service: createOpaqueSessionService({ repository, ttlSeconds, clock: () => now }), rows, advance: seconds => { now += seconds * 1000; } };
}

test('creates a 256-bit opaque token and persists only its digest', async () => {
  const { service, rows } = fixture();
  const result = await service.create({ issuer: 'https://id.example', subject: 'user-42' });
  assert.match(result.token, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(rows.size, 1);
  const stored = [...rows.values()][0];
  assert.equal(Object.hasOwn(stored, 'token'), false);
  assert.notEqual(stored.tokenHash, result.token);
  assert.equal(result.session.subject, 'user-42');
  assert.equal(result.session.expiresAt - result.session.createdAt, 3600);
});

test('authenticates valid tokens and returns verified issuer and subject only', async () => {
  const { service } = fixture();
  const created = await service.create({ issuer: 'issuer-a', subject: 'subject-a' });
  const principal = await service.authenticate(created.token);
  assert.equal(principal.verified, true);
  assert.equal(principal.issuer, 'issuer-a');
  assert.equal(principal.subject, 'subject-a');
  assert.equal(Object.hasOwn(principal, 'token'), false);
});

test('rejects malformed, unknown, revoked and expired tokens', async () => {
  const { service, advance } = fixture({ ttlSeconds: 60 });
  assert.equal(await service.authenticate('not-a-token'), null);
  const created = await service.create({ issuer: 'issuer-a', subject: 'subject-a' });
  assert.equal(await service.revoke(created.token), true);
  assert.equal(await service.authenticate(created.token), null);
  const second = await service.create({ issuer: 'issuer-a', subject: 'subject-b' });
  advance(60);
  assert.equal(await service.authenticate(second.token), null);
});

test('rotation invalidates the old token and returns a distinct replacement', async () => {
  const { service } = fixture();
  const created = await service.create({ issuer: 'issuer-a', subject: 'subject-a' });
  const rotated = await service.rotate(created.token);
  assert.ok(rotated);
  assert.notEqual(rotated.token, created.token);
  assert.equal(await service.authenticate(created.token), null);
  assert.equal((await service.authenticate(rotated.token)).subject, 'subject-a');
});

test('rotation is single-use under sequential replay', async () => {
  const { service } = fixture();
  const created = await service.create({ issuer: 'issuer-a', subject: 'subject-a' });
  assert.ok(await service.rotate(created.token));
  assert.equal(await service.rotate(created.token), null);
});

test('validates issuer, subject, metadata and bounded TTL', async () => {
  const { service } = fixture();
  await assert.rejects(service.create({ issuer: '', subject: 'user' }), /Issuer/);
  await assert.rejects(service.create({ issuer: 'issuer', subject: ' ' }), /Subject/);
  await assert.rejects(service.create({ issuer: 'issuer', subject: 'user', metadata: [] }), /metadata/);
  assert.throws(() => createOpaqueSessionService({ repository: {}, ttlSeconds: 1 }), /repository/);
  const { repository } = fixture();
  assert.throws(() => createOpaqueSessionService({ repository: fixture().service, ttlSeconds: 1 }), /repository/);
});

test('requires a complete durable adapter and rejects weak entropy configuration', () => {
  const repository = {
    insertSession() {}, findActiveSessionByTokenHash() {}, touchSession() {},
    revokeSession() {}, consumeAndRotateSession() {}
  };
  assert.throws(() => createOpaqueSessionService({ repository, tokenBytes: 16 }), /256 bits/);
  assert.throws(() => createOpaqueSessionService({ repository, ttlSeconds: 31 * 86400 }), /TTL/);
});

test('revocation is idempotent and invalid token revocation is harmless', async () => {
  const { service } = fixture();
  const created = await service.create({ issuer: 'issuer-a', subject: 'subject-a' });
  assert.equal(await service.revoke('bad'), false);
  assert.equal(await service.revoke(created.token), true);
  assert.equal(await service.revoke(created.token), false);
});
