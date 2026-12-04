/**
 * Strict, side-effect-free Video Studio runtime configuration parser.
 *
 * The caller supplies an environment-like object. This module never reads
 * process.env, prints secret values, creates cloud resources, or provisions
 * credentials. Secret references are identifiers, not secret material.
 */
const REQUIRED = ["DATABASE_URL", "APP_ORIGIN", "IDENTITY_ISSUER", "MEDIA_BUCKET", "MEDIA_REGION",
  "MEDIA_KMS_KEY_REF", "IDENTITY_HMAC_KEY_REF", "AUDIT_HMAC_KEY_REF"];
const NAME = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;
export class RuntimeConfigError extends Error {
  constructor(message, code = "RUNTIME_CONFIG_INVALID", fields = []) {
    super(message); this.name = "RuntimeConfigError"; this.code = code; this.fields = Object.freeze([...fields]);
  }
}
function value(env, key, fallback) {
  const result = env[key] === undefined || env[key] === "" ? fallback : env[key];
  return result;
}
function text(input, key, max = 512) {
  if (typeof input !== "string" || !input.trim() || input.length > max || input.trim() !== input) throw new RuntimeConfigError(key + " is required and must be bounded.", "CONFIG_FIELD_INVALID", [key]);
  return input;
}
function integer(input, key, fallback, min, max) {
  const raw = value(input, key, String(fallback));
  if (typeof raw !== "string" && typeof raw !== "number") throw new RuntimeConfigError(key + " must be an integer.", "CONFIG_FIELD_INVALID", [key]);
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) throw new RuntimeConfigError(key + " is outside the permitted range.", "CONFIG_FIELD_INVALID", [key]);
  return parsed;
}
function httpsOrigin(raw, key) {
  let parsed;
  try { parsed = new URL(text(raw, key)); } catch { throw new RuntimeConfigError(key + " must be a valid HTTPS origin.", "CONFIG_URL_INVALID", [key]); }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.pathname !== "/" || parsed.search || parsed.hash) {
    throw new RuntimeConfigError(key + " must be a credential-free HTTPS origin without path, query or fragment.", "CONFIG_URL_INVALID", [key]);
  }
  return parsed.origin;
}
function databaseUrl(raw) {
  let parsed;
  try { parsed = new URL(text(raw, "DATABASE_URL", 2048)); } catch { throw new RuntimeConfigError("DATABASE_URL is invalid.", "CONFIG_URL_INVALID", ["DATABASE_URL"]); }
  if (!["postgres:", "postgresql:"].includes(parsed.protocol) || !parsed.hostname || !parsed.pathname || parsed.pathname === "/") {
    throw new RuntimeConfigError("DATABASE_URL must be a PostgreSQL connection URL.", "CONFIG_URL_INVALID", ["DATABASE_URL"]);
  }
  return parsed.toString();
}
function reference(raw, key) {
  const result = text(raw, key, 256);
  if (!/^[A-Za-z0-9][A-Za-z0-9_.:-]*(?:\/[A-Za-z0-9][A-Za-z0-9_.:-]*)*$/.test(result)) throw new RuntimeConfigError(key + " must be a non-secret key reference identifier.", "CONFIG_FIELD_INVALID", [key]);
  return result;
}
function parseOrigins(raw, appOrigin) {
  const values = raw === undefined || raw === "" ? [appOrigin] : String(raw).split(",").map(item => item.trim());
  if (!values.length || values.length > 20 || values.some(item => !item)) throw new RuntimeConfigError("CORS_ORIGINS must contain one to twenty origins.", "CONFIG_FIELD_INVALID", ["CORS_ORIGINS"]);
  const origins = values.map(item => httpsOrigin(item, "CORS_ORIGINS"));
  if (new Set(origins).size !== origins.length) throw new RuntimeConfigError("CORS_ORIGINS contains duplicates.", "CONFIG_FIELD_INVALID", ["CORS_ORIGINS"]);
  if (!origins.includes(appOrigin)) throw new RuntimeConfigError("APP_ORIGIN must be included in CORS_ORIGINS.", "CONFIG_FIELD_INVALID", ["CORS_ORIGINS"]);
  return Object.freeze(origins);
}
export function parseVideoStudioRuntimeConfig(env = {}) {
  if (!env || typeof env !== "object" || Array.isArray(env)) throw new TypeError("An environment-like object is required.");
  const missing = REQUIRED.filter(key => typeof env[key] !== "string" || !env[key].trim());
  if (missing.length) throw new RuntimeConfigError("Required Video Studio runtime configuration is missing.", "CONFIG_REQUIRED_FIELDS_MISSING", missing);
  const appOrigin = httpsOrigin(env.APP_ORIGIN, "APP_ORIGIN");
  const config = {
    databaseUrl: databaseUrl(env.DATABASE_URL),
    appOrigin,
    identityIssuer: httpsOrigin(env.IDENTITY_ISSUER, "IDENTITY_ISSUER"),
    corsOrigins: parseOrigins(env.CORS_ORIGINS, appOrigin),
    media: Object.freeze({
      bucket: text(env.MEDIA_BUCKET, "MEDIA_BUCKET", 255),
      region: text(env.MEDIA_REGION, "MEDIA_REGION", 64),
      endpoint: env.MEDIA_ENDPOINT ? httpsOrigin(env.MEDIA_ENDPOINT, "MEDIA_ENDPOINT") : null,
      kmsKeyRef: reference(env.MEDIA_KMS_KEY_REF, "MEDIA_KMS_KEY_REF"),
      maxObjectBytes: integer(env, "MEDIA_MAX_OBJECT_BYTES", 2 * 1024 ** 3, 1, 200 * 1024 ** 3),
      signedUrlTtlSeconds: integer(env, "MEDIA_SIGNED_URL_TTL_SECONDS", 300, 30, 900)
    }),
    identity: Object.freeze({
      hmacKeyRef: reference(env.IDENTITY_HMAC_KEY_REF, "IDENTITY_HMAC_KEY_REF"),
      auditKeyRef: reference(env.AUDIT_HMAC_KEY_REF, "AUDIT_HMAC_KEY_REF"),
      sessionTtlSeconds: integer(env, "IDENTITY_SESSION_TTL_SECONDS", 3600, 300, 30 * 86400),
      passwordResetTtlSeconds: integer(env, "IDENTITY_PASSWORD_RESET_TTL_SECONDS", 1800, 300, 7200)
    }),
    render: Object.freeze({
      workerCount: integer(env, "RENDER_WORKER_COUNT", 2, 1, 32),
      workerLeaseMs: integer(env, "RENDER_WORKER_LEASE_MS", 120000, 1000, 3600000),
      maxAttempts: integer(env, "RENDER_MAX_ATTEMPTS", 5, 1, 20),
      maxQueueDepth: integer(env, "RENDER_MAX_QUEUE_DEPTH", 500, 1, 1000000),
      tempStorageBytes: integer(env, "RENDER_TEMP_STORAGE_BYTES", 20 * 1024 ** 3, 1024 ** 3, 2 * 1024 ** 4)
    }),
    security: Object.freeze({
      requireMalwareScan: value(env, "REQUIRE_MALWARE_SCAN", "true") === "true",
      requireMediaProbe: value(env, "REQUIRE_MEDIA_PROBE", "true") === "true",
      trustProxy: value(env, "TRUST_PROXY", "false") === "true",
      allowInsecureLocalDevelopment: value(env, "ALLOW_INSECURE_LOCAL_DEVELOPMENT", "false") === "true"
    })
  };
  if (config.identity.hmacKeyRef === config.identity.auditKeyRef) {
    throw new RuntimeConfigError("Identity and audit HMAC key references must be distinct.", "KEY_SEPARATION_REQUIRED", ["IDENTITY_HMAC_KEY_REF", "AUDIT_HMAC_KEY_REF"]);
  }
  for (const key of ["REQUIRE_MALWARE_SCAN", "REQUIRE_MEDIA_PROBE", "TRUST_PROXY", "ALLOW_INSECURE_LOCAL_DEVELOPMENT"]) {
    if (env[key] !== undefined && !["true", "false"].includes(env[key])) throw new RuntimeConfigError(key + " must be true or false.", "CONFIG_FIELD_INVALID", [key]);
  }
  return Object.freeze(config);
}
export function describeRuntimeConfig(config) {
  if (!config || !config.media || !config.identity || !config.render || !config.security) throw new TypeError("Parsed runtime config is required.");
  return Object.freeze({
    appOrigin: config.appOrigin,
    identityIssuer: config.identityIssuer,
    corsOriginCount: config.corsOrigins.length,
    databaseConfigured: Boolean(config.databaseUrl),
    media: Object.freeze({
      bucketConfigured: Boolean(config.media.bucket), region: config.media.region,
      endpointConfigured: Boolean(config.media.endpoint), kmsKeyReferenceConfigured: Boolean(config.media.kmsKeyRef),
      maxObjectBytes: config.media.maxObjectBytes, signedUrlTtlSeconds: config.media.signedUrlTtlSeconds
    }),
    identity: Object.freeze({
      hmacKeyConfigured: Boolean(config.identity.hmacKeyRef),
      auditKeyConfigured: Boolean(config.identity.auditKeyRef),
      sessionTtlSeconds: config.identity.sessionTtlSeconds,
      passwordResetTtlSeconds: config.identity.passwordResetTtlSeconds
    }),
    render: config.render,
    security: config.security
  });
}
