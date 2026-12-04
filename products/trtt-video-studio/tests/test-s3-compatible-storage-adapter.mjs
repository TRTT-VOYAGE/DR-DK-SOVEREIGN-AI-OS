import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createS3CompatibleStorageAdapter } from "../prototype/s3-compatible-storage-adapter.mjs";

const names = [
  "CreateMultipartUploadCommand","UploadPartCommand","CompleteMultipartUploadCommand",
  "AbortMultipartUploadCommand","HeadObjectCommand","GetObjectCommand","DeleteObjectCommand"
];
const commands = Object.fromEntries(names.map(name => [name, class {
  constructor(input) { this.input = input; this.kind = name; }
}]));
async function* body(bytes, chunkSize = 3) {
  for (let index = 0; index < bytes.length; index += chunkSize) yield bytes.subarray(index,index+chunkSize);
}
function fixture(options = {}) {
  const calls = [];
  const bytes = Buffer.from(options.bytes ?? "media-bytes");
  const client = {
    async send(command) {
      calls.push(command);
      if (options.sendError) throw options.sendError;
      if (command.kind === "CreateMultipartUploadCommand") return { UploadId:"provider-upload-1" };
      if (command.kind === "CompleteMultipartUploadCommand") return { Location:"https://bucket.example.test/object", ETag:"complete-etag" };
      if (command.kind === "HeadObjectCommand") return { ContentLength: options.contentLength ?? bytes.length, ContentType:"video/mp4", ETag:"head-etag" };
      if (command.kind === "GetObjectCommand") return { Body: body(bytes,2) };
      if (command.kind === "DeleteObjectCommand") return { $metadata:{requestId:"delete-1"} };
      if (command.kind === "AbortMultipartUploadCommand") return { $metadata:{requestId:"abort-1"} };
      return {};
    }
  };
  const signed = [];
  const adapter = createS3CompatibleStorageAdapter({
    client,commands,bucket:"private-media",
    getSignedUrl:async (_client,command,options2)=>{
      signed.push({command,options:options2});
      return options.signerUrl ?? "https://private-media.example.test/signed";
    }
  });
  return {adapter,calls,signed,bytes};
}

test("factory requires client, command constructors, presigner and bucket",()=>{
  assert.throws(()=>createS3CompatibleStorageAdapter(),/client/);
  assert.throws(()=>createS3CompatibleStorageAdapter({client:{send(){}},commands:{},getSignedUrl(){},bucket:"bucket"}),/constructors/);
  assert.throws(()=>createS3CompatibleStorageAdapter({client:{send(){}},commands,getSignedUrl(){},bucket:""}),/Bucket/);
  assert.throws(()=>createS3CompatibleStorageAdapter({client:{send(){}},commands,getSignedUrl(){},bucket:"bucket",urlTtlSeconds:5}),/lifetime/);
});

test("multipart creation sends private bucket, safe key and content metadata",async()=>{
  const f=fixture();
  const result=await f.adapter.createMultipartUpload({
    key:"tenant-a/project-a/media/asset-1",contentType:"video/mp4",
    metadata:{tenantId:"tenant-a",assetId:"asset-1"}
  });
  assert.equal(result.uploadId,"provider-upload-1");
  assert.equal(f.calls[0].kind,"CreateMultipartUploadCommand");
  assert.equal(f.calls[0].input.Bucket,"private-media");
  assert.equal(f.calls[0].input.Key,"tenant-a/project-a/media/asset-1");
  assert.equal(f.calls[0].input.Metadata.tenantid,"tenant-a");
});

test("multipart creation rejects traversal and invalid metadata keys",async()=>{
  const f=fixture();
  await assert.rejects(f.adapter.createMultipartUpload({key:"../secret",contentType:"video/mp4"}),/unsafe/);
  await assert.rejects(f.adapter.createMultipartUpload({key:"tenant/a",contentType:"video/mp4",metadata:{"bad key":"x"}}),/metadata key/);
});

test("part URL signing validates part number, expiry and HTTPS output",async()=>{
  const f=fixture();
  const url=await f.adapter.createPartUrl({key:"tenant-a/project-a/media/a",uploadId:"provider-id",partNumber:2,expiresInSeconds:120});
  assert.match(url,/^https:/);
  assert.equal(f.signed[0].command.kind,"UploadPartCommand");
  assert.equal(f.signed[0].command.input.PartNumber,2);
  assert.deepEqual(f.signed[0].options,{expiresIn:120});
  await assert.rejects(f.adapter.createPartUrl({key:"tenant/a",uploadId:"id",partNumber:0}),/part number/);
  await assert.rejects(f.adapter.createPartUrl({key:"tenant/a",uploadId:"id",partNumber:1,expiresInSeconds:5}),/lifetime/);
});

test("part and download URL signing reject insecure presigner output",async()=>{
  const f=fixture({signerUrl:"http://unsafe.example.test/object"});
  await assert.rejects(f.adapter.createPartUrl({key:"tenant/a",uploadId:"id",partNumber:1}),/HTTPS/);
  await assert.rejects(f.adapter.createDownloadUrl({key:"tenant/a"}),/HTTPS/);
});

test("completion preserves ordered part ETags and returns provider metadata",async()=>{
  const f=fixture();
  const result=await f.adapter.completeMultipartUpload({
    key:"tenant-a/project-a/media/a",uploadId:"provider-id",
    parts:[{partNumber:1,etag:"etag-1"},{partNumber:2,etag:"etag-2"}]
  });
  assert.equal(result.etag,"complete-etag");
  assert.deepEqual(f.calls[0].input.MultipartUpload.Parts,[
    {PartNumber:1,ETag:"etag-1"},{PartNumber:2,ETag:"etag-2"}
  ]);
});

test("completion rejects missing, unordered and unsafe ETags",async()=>{
  const f=fixture();
  await assert.rejects(f.adapter.completeMultipartUpload({key:"tenant/a",uploadId:"id",parts:[]}),/completion list/);
  await assert.rejects(f.adapter.completeMultipartUpload({
    key:"tenant/a",uploadId:"id",parts:[{partNumber:2,etag:"etag"}]
  }),/contiguous/);
  await assert.rejects(f.adapter.completeMultipartUpload({
    key:"tenant/a",uploadId:"id",parts:[{partNumber:1,etag:"bad\netag"}]
  }),/invalid/);
});

test("headObject streams actual bytes and computes a server-side SHA-256 digest",async()=>{
  const f=fixture({bytes:"known-media"});
  const result=await f.adapter.headObject({key:"tenant-a/project-a/media/a"});
  assert.equal(result.size,Buffer.byteLength("known-media"));
  assert.equal(result.checksum,createHash("sha256").update("known-media").digest("hex"));
  assert.equal(result.contentType,"video/mp4");
  assert.deepEqual(f.calls.map(x=>x.kind),["HeadObjectCommand","GetObjectCommand"]);
});

test("headObject fails closed when stream size differs from provider metadata",async()=>{
  const f=fixture({bytes:"short",contentLength:100});
  await assert.rejects(f.adapter.headObject({key:"tenant/a"}),/byte length/);
});

test("headObject rejects non-iterable provider bodies and oversized objects",async()=>{
  const f=fixture();
  f.adapter;
  const noBody = createS3CompatibleStorageAdapter({
    client:{async send(command){return command.kind==="HeadObjectCommand"?{ContentLength:2}:{Body:{}};}},
    commands,getSignedUrl:async()=>"https://private.example.test/x",bucket:"private"
  });
  await assert.rejects(noBody.headObject({key:"tenant/a"}),/async-iterable/);
  const large = createS3CompatibleStorageAdapter({
    client:{async send(){return {ContentLength:2147483649};}},
    commands,getSignedUrl:async()=>"https://private.example.test/x",bucket:"private"
  });
  await assert.rejects(large.headObject({key:"tenant/a"}),/size/);
});

test("abort and delete operations use the configured private bucket",async()=>{
  const f=fixture();
  assert.equal((await f.adapter.abortMultipartUpload({key:"tenant/a",uploadId:"provider-id"})).aborted,true);
  assert.equal((await f.adapter.deleteObject({key:"tenant/a"})).deleted,true);
  assert.equal(f.calls[0].input.Bucket,"private-media");
  assert.equal(f.calls[1].input.Bucket,"private-media");
});

test("download URLs are short-lived and use the private object key",async()=>{
  const f=fixture();
  const url=await f.adapter.createDownloadUrl({key:"tenant-a/project-a/media/a",expiresInSeconds:600});
  assert.match(url,/^https:/);
  assert.equal(f.signed[0].command.kind,"GetObjectCommand");
  assert.equal(f.signed[0].command.input.Key,"tenant-a/project-a/media/a");
  assert.deepEqual(f.signed[0].options,{expiresIn:600});
  await assert.rejects(f.adapter.createDownloadUrl({key:"tenant/a",expiresInSeconds:901}),/lifetime/);
});

test("provider exceptions propagate without logging or rewriting credentials",async()=>{
  const f=fixture({sendError:Object.assign(new Error("secret provider response"),{code:"ACCESS_DENIED"})});
  await assert.rejects(f.adapter.createMultipartUpload({key:"tenant/a",contentType:"video/mp4"}),/secret provider response/);
});
