import test from "node:test";
import assert from "node:assert/strict";
import { createPostgresMediaAssetRepository } from "../prototype/postgres-media-asset-repository.mjs";

const tenant = "tenant-a";
const stamp = "2026-12-03T10:00:00.000Z";
const checksum = "a".repeat(64);
const uploadRow = (overrides = {}) => ({
  id:"asset-1",tenant_id:tenant,project_id:"project-a",subject:"user-a",
  object_key:"tenant-a/project-a/media/asset-1",provider_upload_id:"provider-id",
  file_name:"clip.mp4",content_type:"video/mp4",expected_bytes:"10",
  checksum_sha256:checksum,part_size:5242880,expected_parts:1,status:"initiated",
  expires_at:stamp,created_at:stamp,completed_at:null,...overrides
});
const assetRow = (overrides = {}) => ({
  id:"asset-1",tenant_id:tenant,project_id:"project-a",subject:"user-a",
  object_key:"tenant-a/project-a/media/asset-1",file_name:"clip.mp4",
  content_type:"video/mp4",size_bytes:"10",checksum_sha256:checksum,
  status:"active",created_at:stamp,deleted_at:null,...overrides
});

function harness(responses = []) {
  const calls = [];
  let index = 0;
  let released = 0;
  const client = {
    async query(sql, values = []) {
      calls.push({sql:String(sql),values});
      const text = String(sql).trim();
      if (["BEGIN","COMMIT","ROLLBACK"].includes(text) ||
          text.includes("set_config('app.tenant_id'")) return {rows:[]};
      const response = responses[index++] ?? {rows:[]};
      if (response instanceof Error) throw response;
      return response;
    },
    release(){released++;}
  };
  return {pool:{async connect(){return client;}},calls,get released(){return released;}};
}
const repoFor = h => createPostgresMediaAssetRepository({pool:h.pool,tenantId:tenant});

test("factory validates pool and tenant identity",()=>{
  assert.throws(()=>createPostgresMediaAssetRepository(),/pool/);
  const h=harness();
  assert.throws(()=>createPostgresMediaAssetRepository({pool:h.pool,tenantId:"../x"}),/Tenant/);
});

test("createUpload writes tenant-bound metadata in a transaction",async()=>{
  const h=harness([{rows:[uploadRow()]}]);
  const result=await repoFor(h).createUpload({
    id:"asset-1",tenantId:tenant,projectId:"project-a",subject:"user-a",
    objectKey:"tenant-a/project-a/media/asset-1",providerUploadId:"provider-id",
    fileName:"clip.mp4",contentType:"video/mp4",expectedBytes:10,
    checksum,partSize:5242880,expectedParts:1,status:"initiated",
    expiresAt:stamp,createdAt:stamp
  });
  assert.equal(result.expectedBytes,10);
  assert.equal(h.calls[0].sql.trim(),"BEGIN");
  assert.match(h.calls[1].sql,/set_config\('app\.tenant_id', \$1, true\)/);
  assert.match(h.calls[2].sql,/INSERT INTO video_studio_media_uploads/);
  assert.deepEqual(h.calls[2].values.slice(0,3),[tenant,"asset-1","project-a"]);
  assert.equal(h.calls.at(-1).sql.trim(),"COMMIT");
  assert.equal(h.released,1);
});

test("createUpload rejects tenant-context mismatch before connecting",async()=>{
  const h=harness();
  await assert.rejects(repoFor(h).createUpload({tenantId:"tenant-b"}),/Tenant context mismatch/);
  assert.equal(h.calls.length,0);
});

test("getUpload uses both tenant and upload id predicates",async()=>{
  const h=harness([{rows:[uploadRow()]}]);
  const result=await repoFor(h).getUpload({tenantId:tenant,id:"asset-1"});
  assert.equal(result.providerUploadId,"provider-id");
  assert.match(h.calls[2].sql,/tenant_id = \$1 AND id = \$2/);
  assert.deepEqual(h.calls[2].values,[tenant,"asset-1"]);
});

test("cross-tenant getUpload fails closed without querying",async()=>{
  const h=harness();
  assert.equal(await repoFor(h).getUpload({tenantId:"tenant-b",id:"asset-1"}),null);
  assert.equal(h.calls.length,0);
});

test("markUploadState permits only known lifecycle states",async()=>{
  const h=harness([{rows:[{id:"asset-1"}]}]);
  assert.equal(await repoFor(h).markUploadState({tenantId:tenant,id:"asset-1",status:"completing"}),true);
  assert.match(h.calls[2].sql,/status IN \('initiated','completing','failed','expired'\)/);
  await assert.rejects(repoFor(h).markUploadState({tenantId:tenant,id:"asset-1",status:"unknown"}),/state/);
});

test("finalizeUpload locks upload and atomically inserts asset then completes session",async()=>{
  const h=harness([
    {rows:[{id:"asset-1",project_id:"project-a",object_key:"tenant-a/project-a/media/asset-1",expected_bytes:"10",checksum_sha256:checksum,status:"completing"}]},
    {rows:[assetRow()]},
    {rows:[{id:"asset-1"}]}
  ]);
  const result=await repoFor(h).finalizeUpload({tenantId:tenant,uploadId:"asset-1",asset:{
    id:"asset-1",tenantId:tenant,projectId:"project-a",subject:"user-a",
    objectKey:"tenant-a/project-a/media/asset-1",fileName:"clip.mp4",
    contentType:"video/mp4",size:10,checksum,status:"active",createdAt:stamp
  }});
  assert.equal(result.status,"active");
  assert.match(h.calls[2].sql,/FOR UPDATE/);
  assert.match(h.calls[3].sql,/INSERT INTO video_studio_media_assets/);
  assert.match(h.calls[4].sql,/SET status = 'completed'/);
  assert.equal(h.calls.at(-1).sql.trim(),"COMMIT");
});

test("finalizeUpload rolls back when the upload state or checksum does not match",async()=>{
  const h=harness([{rows:[{id:"asset-1",project_id:"project-a",object_key:"tenant-a/project-a/media/asset-1",expected_bytes:"10",checksum_sha256:"b".repeat(64),status:"completing"}]}]);
  await assert.rejects(repoFor(h).finalizeUpload({tenantId:tenant,uploadId:"asset-1",asset:{
    id:"asset-1",tenantId:tenant,projectId:"project-a",subject:"user-a",
    objectKey:"tenant-a/project-a/media/asset-1",fileName:"clip.mp4",
    contentType:"video/mp4",size:10,checksum,status:"active",createdAt:stamp
  }}),error=>error.code==="UPLOAD_STATE_CONFLICT");
  assert.equal(h.calls.at(-1).sql.trim(),"ROLLBACK");
  assert.equal(h.released,1);
});

test("listAssets uses tenant/project filters, stable ordering and bounded page size",async()=>{
  const h=harness([{rows:[assetRow()]}]);
  const result=await repoFor(h).listAssets({tenantId:tenant,projectId:"project-a",limit:25});
  assert.equal(result.length,1);
  assert.match(h.calls[2].sql,/tenant_id = \$1 AND project_id = \$2 AND status = 'active'/);
  assert.match(h.calls[2].sql,/ORDER BY created_at DESC, id DESC LIMIT \$3/);
  assert.deepEqual(h.calls[2].values,[tenant,"project-a",25]);
  await assert.rejects(repoFor(h).listAssets({tenantId:tenant,projectId:"project-a",limit:1000}),/limit/);
});

test("listAssets cursor is parameterized and not interpolated",async()=>{
  const h=harness([{rows:[]}]);
  await repoFor(h).listAssets({tenantId:tenant,projectId:"project-a",limit:10,before:stamp});
  assert.match(h.calls[2].sql,/\(created_at, id\) < \(\$3::timestamptz, \$4\)/);
  assert.deepEqual(h.calls[2].values,[tenant,"project-a",stamp,10]);
});

test("getAsset never returns a different tenant row",async()=>{
  const h=harness([{rows:[]}]);
  assert.equal(await repoFor(h).getAsset({tenantId:"tenant-b",id:"asset-1"}),null);
  assert.equal(h.calls.length,0);
});

test("markAssetDeleting is a compare-and-set transition",async()=>{
  const h=harness([{rows:[{id:"asset-1"}]}]);
  assert.equal(await repoFor(h).markAssetDeleting({tenantId:tenant,id:"asset-1"}),true);
  assert.match(h.calls[2].sql,/status = 'deleting'.*status = 'active'/s);
});

test("finishAssetDelete requires deleting state and records timestamp",async()=>{
  const h=harness([{rows:[{id:"asset-1"}]}]);
  assert.equal(await repoFor(h).finishAssetDelete({tenantId:tenant,id:"asset-1",deletedAt:stamp}),true);
  assert.match(h.calls[2].sql,/status = 'deleted', deleted_at = \$3/);
  assert.deepEqual(h.calls[2].values,[tenant,"asset-1",stamp]);
});

test("database failure rolls back and always releases the connection",async()=>{
  const h=harness([new Error("database unavailable")]);
  await assert.rejects(repoFor(h).getAsset({tenantId:tenant,id:"asset-1"}),/database unavailable/);
  assert.equal(h.calls.at(-1).sql.trim(),"ROLLBACK");
  assert.equal(h.released,1);
});

test("database rows with invalid states or sizes are rejected",async()=>{
  const badState=harness([{rows:[assetRow({status:"unknown"})]}]);
  await assert.rejects(repoFor(badState).getAsset({tenantId:tenant,id:"asset-1"}),/invalid asset row/);
  const badSize=harness([{rows:[assetRow({size_bytes:"-1"})]}]);
  await assert.rejects(repoFor(badSize).getAsset({tenantId:tenant,id:"asset-1"}),/invalid asset row/);
});


test("listExpiredUploads selects only expired initiated sessions with a bounded cursor",async()=>{
  const h=harness([{rows:[uploadRow({status:"initiated"})]}]);
  const result=await repoFor(h).listExpiredUploads({tenantId:tenant,before:stamp,limit:12});
  assert.equal(result.length,1);
  assert.match(h.calls[2].sql,/status = 'initiated' AND expires_at <= \$2/);
  assert.match(h.calls[2].sql,/ORDER BY expires_at ASC, id ASC LIMIT \$3/);
  assert.deepEqual(h.calls[2].values,[tenant,stamp,12]);
  await assert.rejects(repoFor(h).listExpiredUploads({tenantId:tenant,before:stamp,limit:201}),/limit/);
});

test("listDeletingAssets selects only tenant-owned deletion work",async()=>{
  const h=harness([{rows:[assetRow({status:"deleting"})]}]);
  const result=await repoFor(h).listDeletingAssets({tenantId:tenant,limit:9});
  assert.equal(result[0].status,"deleting");
  assert.match(h.calls[2].sql,/tenant_id = \$1 AND status = 'deleting'/);
  assert.match(h.calls[2].sql,/ORDER BY created_at ASC, id ASC LIMIT \$2/);
  assert.deepEqual(h.calls[2].values,[tenant,9]);
});

test("maintenance queries fail closed for a different tenant",async()=>{
  const h=harness();
  assert.deepEqual(await repoFor(h).listExpiredUploads({tenantId:"tenant-b",before:stamp}),[]);
  assert.deepEqual(await repoFor(h).listDeletingAssets({tenantId:"tenant-b"}),[]);
  assert.equal(h.calls.length,0);
});
