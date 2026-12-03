/**
 * Bounded, tenant-scoped reconciliation for expired multipart sessions and
 * provider objects whose metadata deletion was interrupted.
 *
 * This is an explicitly invoked maintenance primitive. It does not schedule
 * itself, provision cloud services, or accept tenant IDs from browser input.
 */
const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;
const MAX_BATCH = 200;

export class MediaReconciliationError extends Error {
  constructor(message, code = "MEDIA_RECONCILIATION_ERROR") {
    super(message);
    this.name = "MediaReconciliationError";
    this.code = code;
  }
}

function validTenant(value) {
  if (typeof value !== "string" || !ID.test(value)) throw new TypeError("Verified tenant id is required.");
  return value;
}

function safeCode(error) {
  const value = typeof error?.code === "string" ? error.code : "PROVIDER_OPERATION_FAILED";
  return /^[A-Z0-9_]{1,64}$/.test(value) ? value : "PROVIDER_OPERATION_FAILED";
}

function requireMethods(target, names, label) {
  if (!target || names.some(name => typeof target[name] !== "function")) {
    throw new TypeError(label + " is incomplete.");
  }
}

export function createMediaLifecycleReconciler({
  tenantId,
  repository,
  storage,
  quota,
  clock = () => Date.now(),
  batchLimit = 50
} = {}) {
  const tenant = validTenant(tenantId);
  requireMethods(repository, [
    "listExpiredUploads", "listDeletingAssets", "markUploadState", "finishAssetDelete"
  ], "Media repository");
  requireMethods(storage, ["abortMultipartUpload", "deleteObject"], "Private object storage");
  requireMethods(quota, ["release"], "Media quota adapter");
  if (typeof clock !== "function") throw new TypeError("clock must be a function.");
  if (!Number.isSafeInteger(batchLimit) || batchLimit < 1 || batchLimit > MAX_BATCH) {
    throw new RangeError("Reconciliation batch limit must be between 1 and 200.");
  }

  async function expireUploads() {
    const rows = await repository.listExpiredUploads({
      tenantId: tenant,
      before: new Date(clock()).toISOString(),
      limit: batchLimit
    });
    const results = [];
    for (const row of rows) {
      if (row.tenantId !== tenant || row.status !== "initiated") {
        results.push(Object.freeze({ id: row.id, status: "skipped", reason: "STATE_OR_TENANT_MISMATCH" }));
        continue;
      }
      try {
        await storage.abortMultipartUpload({ key: row.objectKey, uploadId: row.providerUploadId });
        await quota.release({ tenantId: tenant, reservationId: row.id, bytes: row.expectedBytes });
        await repository.markUploadState({ tenantId: tenant, id: row.id, status: "expired" });
        results.push(Object.freeze({ id: row.id, status: "expired" }));
      } catch (error) {
        results.push(Object.freeze({ id: row.id, status: "retry", code: safeCode(error) }));
      }
    }
    return results;
  }

  async function finishDeletes() {
    const rows = await repository.listDeletingAssets({ tenantId: tenant, limit: batchLimit });
    const results = [];
    for (const row of rows) {
      if (row.tenantId !== tenant || row.status !== "deleting") {
        results.push(Object.freeze({ id: row.id, status: "skipped", reason: "STATE_OR_TENANT_MISMATCH" }));
        continue;
      }
      try {
        await storage.deleteObject({ key: row.objectKey });
        await quota.release({ tenantId: tenant, reservationId: row.id, bytes: row.size });
        await repository.finishAssetDelete({
          tenantId: tenant,
          id: row.id,
          deletedAt: new Date(clock()).toISOString()
        });
        results.push(Object.freeze({ id: row.id, status: "deleted" }));
      } catch (error) {
        results.push(Object.freeze({ id: row.id, status: "retry", code: safeCode(error) }));
      }
    }
    return results;
  }

  async function run() {
    const [uploads, assets] = await Promise.all([expireUploads(), finishDeletes()]);
    const count = status => uploads.filter(x => x.status === status).length +
      assets.filter(x => x.status === status).length;
    return Object.freeze({
      tenantId: tenant,
      checkedAt: new Date(clock()).toISOString(),
      expiredUploads: uploads.filter(x => x.status === "expired").length,
      deletedAssets: assets.filter(x => x.status === "deleted").length,
      retries: count("retry"),
      skipped: count("skipped"),
      uploads: Object.freeze(uploads),
      assets: Object.freeze(assets)
    });
  }

  return Object.freeze({ run, expireUploads, finishDeletes });
}
