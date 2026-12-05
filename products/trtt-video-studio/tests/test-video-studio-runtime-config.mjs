import test from "node:test";
import assert from "node:assert/strict";
import { parseVideoStudioRuntimeConfig, describeRuntimeConfig, RuntimeConfigError } from "../prototype/video-studio-runtime-config.mjs";
const base = {
  DATABASE_URL: "postgresql://video:secret@db.example.test:5432/video",
  APP_ORIGIN: "https://studio.trttvoyage.com",
  IDENTITY_ISSUER: "https://identity.trttvoyage.com",
  MEDIA_BUCKET: "trtt-video-private", MEDIA_REGION: "eu-west-1",
  MEDIA_KMS_KEY_REF: "kms/media-key", IDENTITY_HMAC_KEY_REF: "vault/identity-hmac",
  AUDIT_HMAC_KEY_REF: "vault/audit-hmac"
};
test("parses minimum secure runtime configuration", () => {
  const config = parseVideoStudioRuntimeConfig(base);
  assert.equal(config.appOrigin, "https://studio.trttvoyage.com");
  assert.deepEqual(config.corsOrigins, ["https://studio.trttvoyage.com"]);
  assert.equal(config.render.workerCount, 2);
  assert.equal(config.security.requireMalwareScan, true);
});
test("parses explicit safe configuration overrides", () => {
  const config = parseVideoStudioRuntimeConfig({
    ...base, CORS_ORIGINS: "https://studio.trttvoyage.com,https://admin.trttvoyage.com",
    RENDER_WORKER_COUNT: "8", RENDER_MAX_ATTEMPTS: "9",
    MEDIA_SIGNED_URL_TTL_SECONDS: "120", REQUIRE_MEDIA_PROBE: "false"
  });
  assert.equal(config.corsOrigins.length, 2);
  assert.equal(config.render.workerCount, 8);
  assert.equal(config.render.maxAttempts, 9);
  assert.equal(config.media.signedUrlTtlSeconds, 120);
  assert.equal(config.security.requireMediaProbe, false);
});
test("reports missing required fields without revealing values", () => {
  assert.throws(() => parseVideoStudioRuntimeConfig({}), error =>
    error instanceof RuntimeConfigError && error.code === "CONFIG_REQUIRED_FIELDS_MISSING" &&
    error.fields.includes("DATABASE_URL"));
});
test("requires HTTPS origins and issuer", () => {
  for (const patch of [
    { APP_ORIGIN: "http://studio.example.test" },
    { IDENTITY_ISSUER: "http://identity.example.test" },
    { APP_ORIGIN: "https://user:pass@studio.example.test" },
    { APP_ORIGIN: "https://studio.example.test/path" }
  ]) assert.throws(() => parseVideoStudioRuntimeConfig({ ...base, ...patch }), error => error.code === "CONFIG_URL_INVALID");
});
test("requires PostgreSQL database URL", () => {
  for (const DATABASE_URL of ["https://db.example.test", "postgres://", "postgresql:///"]) {
    assert.throws(() => parseVideoStudioRuntimeConfig({ ...base, DATABASE_URL }), error => error.code === "CONFIG_URL_INVALID");
  }
});
test("requires distinct HMAC key references", () => {
  assert.throws(() => parseVideoStudioRuntimeConfig({ ...base, AUDIT_HMAC_KEY_REF: base.IDENTITY_HMAC_KEY_REF }),
    error => error.code === "KEY_SEPARATION_REQUIRED");
});
test("validates CORS origin count, duplicates and app origin membership", () => {
  for (const CORS_ORIGINS of [
    "https://other.example.test",
    "https://studio.trttvoyage.com,https://studio.trttvoyage.com",
    Array.from({ length: 21 }, (_, i) => "https://host" + i + ".example.test").join(",")
  ]) assert.throws(() => parseVideoStudioRuntimeConfig({ ...base, CORS_ORIGINS }));
});
test("rejects unsafe integer runtime limits", () => {
  for (const [key, value] of [
    ["RENDER_WORKER_COUNT", "0"], ["RENDER_WORKER_COUNT", "33"],
    ["RENDER_WORKER_LEASE_MS", "10"], ["RENDER_MAX_ATTEMPTS", "21"],
    ["MEDIA_SIGNED_URL_TTL_SECONDS", "10"], ["MEDIA_MAX_OBJECT_BYTES", "-1"]
  ]) assert.throws(() => parseVideoStudioRuntimeConfig({ ...base, [key]: value }));
});
test("rejects malformed booleans", () => {
  for (const key of ["REQUIRE_MALWARE_SCAN", "REQUIRE_MEDIA_PROBE", "TRUST_PROXY", "ALLOW_INSECURE_LOCAL_DEVELOPMENT"]) {
    assert.throws(() => parseVideoStudioRuntimeConfig({ ...base, [key]: "yes" }), error => error.code === "CONFIG_FIELD_INVALID");
  }
});
test("configuration diagnostics redact connection credentials and key references", () => {
  const config = parseVideoStudioRuntimeConfig(base);
  const description = describeRuntimeConfig(config);
  const encoded = JSON.stringify(description);
  assert.equal(encoded.includes("secret"), false);
  assert.equal(encoded.includes("vault/identity-hmac"), false);
  assert.equal(description.databaseConfigured, true);
  assert.equal(description.identity.hmacKeyConfigured, true);
});
test("does not mutate the supplied environment object", () => {
  const input = { ...base };
  const before = { ...input };
  parseVideoStudioRuntimeConfig(input);
  assert.deepEqual(input, before);
});
