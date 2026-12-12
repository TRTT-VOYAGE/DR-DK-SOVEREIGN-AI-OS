import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const sql = await readFile(new URL("../migrations/009_video_studio_render_webhooks.sql", import.meta.url), "utf8");
test("webhook migration defines tenant-scoped outbox and unique event idempotency", () => {
  assert.match(sql, /CREATE TABLE IF NOT EXISTS video_studio_webhook_deliveries/);
  assert.match(sql, /UNIQUE \(tenant_id, endpoint_id, event_id\)/);
  assert.match(sql, /secret_ref varchar\(256\)/);
  assert.doesNotMatch(sql, /secret_value|signing_secret\s+text/i);
});
test("webhook migration enforces state, lease and delivered timestamp invariants", () => {
  assert.match(sql, /status IN \('queued','delivering','delivered','dead_letter'\)/);
  assert.match(sql, /status = 'delivering' AND lease_until IS NOT NULL/);
  assert.match(sql, /status = 'delivered' AND delivered_at IS NOT NULL/);
});
test("webhook migration adds claim and dead-letter indexes", () => {
  assert.match(sql, /video_studio_webhook_delivery_claim_idx/);
  assert.match(sql, /video_studio_webhook_delivery_dead_idx/);
  assert.match(sql, /WHERE status IN \('queued','delivering'\)/);
});
test("webhook migration forces row-level tenant isolation", () => {
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /FORCE ROW LEVEL SECURITY/);
  assert.match(sql, /current_setting\('app.tenant_id', true\)/);
});
test("webhook migration is transaction wrapped", () => {
  assert.match(sql.trim(), /^BEGIN;/);
  assert.match(sql.trim(), /COMMIT;$/);
});
