import test from "node:test";
import assert from "node:assert/strict";
import { createMediaLifecycleReconciler } from "../prototype/media-lifecycle-reconciler.mjs";

const tenant = "tenant-a";
const expiredUpload = (overrides = {}) => ({
  id:"upload-1",tenantId:tenant,status:"initiated",
  objectKey:"tenant-a/project-a/media/upload-1",
  providerUploadId:"provider-secret-id",expectedBytes:10,...overrides
});
const deletingAsset = (overrides = {}) => ({
  id:"asset-1",tenantId:tenant,status:"deleting",
  objectKey:"tenant-a/project-a/media/asset-1",...overrides
});

function fixture(options = {}) {
  const calls = [];
  const uploads = options.uploads ?? [expiredUpload()];
  const assets = options.assets ?? [deletingAsset()];
  const repository = {
    async listExpiredUploads(input) {
      calls.push(["listExpiredUploads",input]);
      return uploads.map(x => structuredClone(x));
    },
    async listDeletingAssets(input) {
      calls.push(["listDeletingAssets",input]);
      return assets.map(x => structuredClone(x));
    },
    async markUploadState(input) {
      calls.push(["markUploadState",input]);
      const row = uploads.find(x => x.id === input.id);
      if (row) row.status = input.status;
      return Boolean(row);
    },
    async finishAssetDelete(input) {
      calls.push(["finishAssetDelete",input]);
      const row = assets.find(x => x.id === input.id);
      if (row) row.status = "deleted";
      return Boolean(row);
    }
  };
  const storage = {
    async abortMultipartUpload(input) {
      calls.push(["abortMultipartUpload",input]);
      if (options.abortError) throw options.abortError;
    },
    async deleteObject(input) {
      calls.push(["deleteObject",input]);
      if (options.deleteError) throw options.deleteError;
    }
  };
  const quota = {
    async release(input) {
      calls.push(["release",input]);
      if (options.releaseError) throw options.releaseError;
    }
  };
  const reconciler = createMediaLifecycleReconciler({
    tenantId:tenant,repository,storage,quota,
    clock:()=>Date.parse("2026-12-03T10:00:00.000Z"),
    batchLimit:options.batchLimit ?? 10
  });
  return {reconciler,calls,uploads,assets};
}

test("factory rejects invalid tenant, adapters and unbounded batch sizes",()=>{
  const f=fixture();
  assert.throws(()=>createMediaLifecycleReconciler({tenantId:"../x"}),/tenant id/);
  assert.throws(()=>createMediaLifecycleReconciler({
    tenantId:tenant,repository:{},storage:{},quota:{}
  }),/repository is incomplete/);
  assert.throws(()=>createMediaLifecycleReconciler({
    tenantId:tenant,repository:{listExpiredUploads(){},listDeletingAssets(){},markUploadState(){},finishAssetDelete(){}},
    storage:{abortMultipartUpload(){},deleteObject(){}},quota:{release(){}},batchLimit:201
  }),/batch limit/);
  assert.ok(f.reconciler);
});

test("run expires stale multipart sessions, releases quota and finishes pending deletes",async()=>{
  const f=fixture();
  const result=await f.reconciler.run();
  assert.equal(result.expiredUploads,1);
  assert.equal(result.deletedAssets,1);
  assert.equal(result.retries,0);
  assert.equal(f.uploads[0].status,"expired");
  assert.equal(f.assets[0].status,"deleted");
  assert.ok(f.calls.some(x=>x[0]==="release"));
  assert.ok(f.calls.some(x=>x[0]==="deleteObject"));
});

test("expired upload query is tenant-bound, time-bounded and page-limited",async()=>{
  const f=fixture({batchLimit:7});
  await f.reconciler.expireUploads();
  const input=f.calls.find(x=>x[0]==="listExpiredUploads")[1];
  assert.equal(input.tenantId,tenant);
  assert.equal(input.before,"2026-12-03T10:00:00.000Z");
  assert.equal(input.limit,7);
});

test("provider abort failure is reported without exposing provider error text",async()=>{
  const f=fixture({abortError:Object.assign(new Error("secret bucket credential"),{code:"ACCESS_DENIED"})});
  const result=await f.reconciler.expireUploads();
  assert.equal(result[0].status,"retry");
  assert.equal(result[0].code,"ACCESS_DENIED");
  assert.equal(JSON.stringify(result).includes("secret bucket credential"),false);
  assert.equal(f.uploads[0].status,"initiated");
});

test("quota release failure remains retryable after provider abort",async()=>{
  const f=fixture({releaseError:Object.assign(new Error("quota offline"),{code:"QUOTA_OFFLINE"})});
  const result=await f.reconciler.expireUploads();
  assert.equal(result[0].status,"retry");
  assert.equal(f.uploads[0].status,"initiated");
});

test("provider delete failure leaves asset in deleting state for retry",async()=>{
  const f=fixture({deleteError:Object.assign(new Error("secret endpoint"),{code:"STORAGE_UNAVAILABLE"})});
  const result=await f.reconciler.finishDeletes();
  assert.equal(result[0].status,"retry");
  assert.equal(result[0].code,"STORAGE_UNAVAILABLE");
  assert.equal(f.assets[0].status,"deleting");
});

test("foreign-tenant and wrong-state rows are skipped without provider calls",async()=>{
  const f=fixture({
    uploads:[expiredUpload({tenantId:"tenant-b"}),expiredUpload({id:"done",status:"completed"})],
    assets:[deletingAsset({tenantId:"tenant-b"}),deletingAsset({id:"active",status:"active"})]
  });
  const result=await f.reconciler.run();
  assert.equal(result.skipped,4);
  assert.equal(f.calls.some(x=>x[0]==="abortMultipartUpload"),false);
  assert.equal(f.calls.some(x=>x[0]==="deleteObject"),false);
});

test("reconciliation reports independent results for upload and asset failures",async()=>{
  const f=fixture({
    uploads:[expiredUpload(),expiredUpload({id:"upload-2"})],
    assets:[deletingAsset(),deletingAsset({id:"asset-2"})],
    abortError:Object.assign(new Error("provider down"),{code:"ABORT_FAILED"}),
    deleteError:Object.assign(new Error("provider down"),{code:"DELETE_FAILED"})
  });
  const result=await f.reconciler.run();
  assert.equal(result.retries,4);
  assert.equal(result.uploads.length,2);
  assert.equal(result.assets.length,2);
});
