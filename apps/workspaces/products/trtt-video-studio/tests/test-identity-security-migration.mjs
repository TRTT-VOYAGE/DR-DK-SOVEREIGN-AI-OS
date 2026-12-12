import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migrationUrl = new URL('../migrations/008_video_studio_identity_security.sql', import.meta.url);

async function migration() {
  return readFile(migrationUrl, 'utf8');
}

test('identity security migration creates privacy-preserving rate-limit buckets', async () => {
  const sql = await migration();
  assert.match(sql, /CREATE TABLE IF NOT EXISTS video_studio_identity_rate_limits/);
  assert.match(sql, /bucket_hash char\(64\) PRIMARY KEY/);
  assert.match(sql, /action text NOT NULL/);
  assert.match(sql, /dimension IN \('ip', 'account', 'email', 'device', 'key'\)/);
  assert.match(sql, /hits integer NOT NULL CHECK \(hits >= 1/);
  assert.match(sql, /blocked_until timestamptz/);
  assert.match(sql, /video_studio_identity_rate_limits_updated_idx/);
});

test('identity security migration persists no raw IP, email, password or bearer token columns in limiter', async () => {
  const sql = await migration();
  const start = sql.indexOf('CREATE TABLE IF NOT EXISTS video_studio_identity_rate_limits');
  const end = sql.indexOf('CREATE INDEX IF NOT EXISTS video_studio_identity_rate_limits_updated_idx');
  const definition = sql.slice(start, end);
  for (const forbidden of ['email text', 'ip_address', 'password text', 'access_token', 'user_agent']) {
    assert.equal(definition.includes(forbidden), false, forbidden);
  }
});

test('identity audit migration stores ordered hash-chain events and pseudonymous stream identifiers', async () => {
  const sql = await migration();
  assert.match(sql, /CREATE TABLE IF NOT EXISTS video_studio_identity_audit_events/);
  assert.match(sql, /stream_fingerprint char\(64\)/);
  assert.match(sql, /sequence bigint NOT NULL CHECK \(sequence >= 1\)/);
  assert.match(sql, /event_payload jsonb NOT NULL/);
  assert.match(sql, /previous_hash char\(64\)/);
  assert.match(sql, /event_hash char\(64\)/);
  assert.match(sql, /UNIQUE \(stream_fingerprint, sequence\)/);
});

test('identity audit migration constrains event types to the implemented allowlist', async () => {
  const sql = await migration();
  for (const event of [
    'account_registered', 'login_succeeded', 'login_failed',
    'password_reset_completed', 'password_changed',
    'account_deactivated', 'session_revoked',
    'rate_limit_triggered', 'authentication_denied'
  ]) assert.ok(sql.includes("'" + event + "'"), event);
});

test('identity audit migration installs database-level append-only mutation protection', async () => {
  const sql = await migration();
  assert.match(sql, /CREATE OR REPLACE FUNCTION video_studio_reject_identity_audit_mutation/);
  assert.match(sql, /RAISE EXCEPTION 'Video Studio identity audit events are append-only'/);
  assert.match(sql, /BEFORE UPDATE OR DELETE ON video_studio_identity_audit_events/);
  assert.match(sql, /EXECUTE FUNCTION video_studio_reject_identity_audit_mutation/);
});

test('identity audit migration indexes account stream pagination and event chronology', async () => {
  const sql = await migration();
  assert.match(sql, /video_studio_identity_audit_stream_idx/);
  assert.match(sql, /ON video_studio_identity_audit_events \(stream_fingerprint, sequence DESC\)/);
  assert.match(sql, /video_studio_identity_audit_created_idx/);
  assert.match(sql, /ON video_studio_identity_audit_events \(created_at DESC\)/);
});

test('identity security migration is transaction wrapped and repeatable', async () => {
  const sql = await migration();
  assert.match(sql.trimStart(), /^BEGIN;/);
  assert.match(sql.trimEnd(), /COMMIT;$/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS/);
  assert.match(sql, /CREATE INDEX IF NOT EXISTS/);
  assert.match(sql, /DROP TRIGGER IF EXISTS/);
});
