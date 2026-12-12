/**
 * AWS SDK v3-compatible private S3 storage adapter.
 *
 * The SDK client, command constructors and presigner are injected so this
 * package does not provision credentials or bind the product to one vendor.
 * SHA-256 is computed by streaming the stored object back through the server;
 * user-supplied metadata is never treated as proof of content integrity.
 */
import { createHash } from "node:crypto";

const MAX_OBJECT_BYTES = 2 * 1024 * 1024 * 1024;
const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;

function requiredString(value, label, max = 512) {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new TypeError(label + " is invalid.");
  }
  return value.trim();
}

function safeKey(value) {
  const key = requiredString(value, "Object key", 512);
  if (key.startsWith("/") || key.includes("\\") ||
      key.split("/").some(part => !part || part === "." || part === "..")) {
    throw new TypeError("Object key is unsafe.");
  }
  return key;
}

function safeHttps(value) {
  let parsed;
  try { parsed = new URL(value); } catch { throw new Error("Presigner returned an invalid URL."); }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
    throw new Error("Presigned URLs must be credential-free HTTPS URLs.");
  }
  return parsed.toString();
}

function requireCommands(commands) {
  const names = [
    "CreateMultipartUploadCommand", "UploadPartCommand",
    "CompleteMultipartUploadCommand", "AbortMultipartUploadCommand",
    "HeadObjectCommand", "GetObjectCommand", "DeleteObjectCommand"
  ];
  if (!commands || names.some(name => typeof commands[name] !== "function")) {
    throw new TypeError("All required S3 command constructors must be injected.");
  }
}

async function hashBody(body, expectedBytes) {
  if (!body || typeof body[Symbol.asyncIterator] !== "function") {
    throw new TypeError("S3 GetObject must return an async-iterable body.");
  }
  const hash = createHash("sha256");
  let size = 0;
  for await (const chunk of body) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += bytes.byteLength;
    if (size > MAX_OBJECT_BYTES || size > expectedBytes) {
      throw new Error("Stored object exceeded its declared byte length.");
    }
    hash.update(bytes);
  }
  if (size !== expectedBytes) throw new Error("Stored object byte length does not match HEAD metadata.");
  return Object.freeze({ size, checksum: hash.digest("hex") });
}

export function createS3CompatibleStorageAdapter({
  client,
  commands,
  getSignedUrl,
  bucket,
  urlTtlSeconds = 300
} = {}) {
  if (!client || typeof client.send !== "function") throw new TypeError("An S3-compatible SDK client is required.");
  requireCommands(commands);
  if (typeof getSignedUrl !== "function") throw new TypeError("An SDK-compatible getSignedUrl function is required.");
  const bucketName = requiredString(bucket, "Bucket name", 255);
  if (!Number.isSafeInteger(urlTtlSeconds) || urlTtlSeconds < 30 || urlTtlSeconds > 900) {
    throw new RangeError("Default presigned URL lifetime must be between 30 and 900 seconds.");
  }

  async function createMultipartUpload({ key, contentType, metadata = {} }) {
    const objectKey = safeKey(key);
    const mime = requiredString(contentType, "Content type", 160);
    const safeMetadata = {};
    for (const [name, value] of Object.entries(metadata)) {
      if (!/^[a-z0-9_-]{1,64}$/i.test(name)) throw new TypeError("Object metadata key is invalid.");
      safeMetadata[name.toLowerCase()] = requiredString(String(value), "Object metadata value", 256);
    }
    const result = await client.send(new commands.CreateMultipartUploadCommand({
      Bucket: bucketName, Key: objectKey, ContentType: mime, Metadata: safeMetadata
    }));
    if (typeof result?.UploadId !== "string" || !result.UploadId.trim()) {
      throw new Error("S3 provider did not return an upload id.");
    }
    return Object.freeze({ uploadId: result.UploadId });
  }

  async function createPartUrl({ key, uploadId, partNumber, expiresInSeconds = urlTtlSeconds }) {
    const objectKey = safeKey(key);
    const id = requiredString(uploadId, "Provider upload id", 512);
    if (!Number.isSafeInteger(partNumber) || partNumber < 1 || partNumber > 10000) {
      throw new RangeError("Multipart part number is invalid.");
    }
    if (!Number.isSafeInteger(expiresInSeconds) || expiresInSeconds < 30 || expiresInSeconds > 900) {
      throw new RangeError("Part URL lifetime must be between 30 and 900 seconds.");
    }
    const command = new commands.UploadPartCommand({
      Bucket: bucketName, Key: objectKey, UploadId: id, PartNumber: partNumber
    });
    return safeHttps(await getSignedUrl(client, command, { expiresIn: expiresInSeconds }));
  }

  async function completeMultipartUpload({ key, uploadId, parts }) {
    const objectKey = safeKey(key);
    const id = requiredString(uploadId, "Provider upload id", 512);
    if (!Array.isArray(parts) || parts.length < 1 || parts.length > 10000) {
      throw new TypeError("A bounded multipart completion list is required.");
    }
    const normalized = parts.map((part, index) => {
      if (part?.partNumber !== index + 1) throw new TypeError("Multipart parts must be contiguous and ordered.");
      const etag = requiredString(part.etag, "Multipart ETag", 256);
      if (/[\r\n\u0000]/.test(etag)) throw new TypeError("Multipart ETag is invalid.");
      return { PartNumber: part.partNumber, ETag: etag };
    });
    const result = await client.send(new commands.CompleteMultipartUploadCommand({
      Bucket: bucketName, Key: objectKey, UploadId: id,
      MultipartUpload: { Parts: normalized }
    }));
    return Object.freeze({ location: result?.Location ?? null, etag: result?.ETag ?? null });
  }

  async function abortMultipartUpload({ key, uploadId }) {
    const result = await client.send(new commands.AbortMultipartUploadCommand({
      Bucket: bucketName, Key: safeKey(key), UploadId: requiredString(uploadId, "Provider upload id", 512)
    }));
    return Object.freeze({ aborted: true, requestId: result?.$metadata?.requestId ?? null });
  }

  async function headObject({ key }) {
    const objectKey = safeKey(key);
    const head = await client.send(new commands.HeadObjectCommand({
      Bucket: bucketName, Key: objectKey
    }));
    const expectedBytes = Number(head?.ContentLength);
    if (!Number.isSafeInteger(expectedBytes) || expectedBytes < 1 || expectedBytes > MAX_OBJECT_BYTES) {
      throw new RangeError("S3 object size is outside the permitted media range.");
    }
    const object = await client.send(new commands.GetObjectCommand({
      Bucket: bucketName, Key: objectKey
    }));
    const digest = await hashBody(object?.Body, expectedBytes);
    return Object.freeze({ ...digest, contentType: head?.ContentType ?? null, etag: head?.ETag ?? null });
  }

  async function deleteObject({ key }) {
    const result = await client.send(new commands.DeleteObjectCommand({
      Bucket: bucketName, Key: safeKey(key)
    }));
    return Object.freeze({ deleted: true, requestId: result?.$metadata?.requestId ?? null });
  }

  async function createDownloadUrl({ key, expiresInSeconds = urlTtlSeconds }) {
    const objectKey = safeKey(key);
    if (!Number.isSafeInteger(expiresInSeconds) || expiresInSeconds < 30 || expiresInSeconds > 900) {
      throw new RangeError("Download URL lifetime must be between 30 and 900 seconds.");
    }
    const command = new commands.GetObjectCommand({ Bucket: bucketName, Key: objectKey });
    return safeHttps(await getSignedUrl(client, command, { expiresIn: expiresInSeconds }));
  }

  return Object.freeze({
    createMultipartUpload,
    createPartUrl,
    completeMultipartUpload,
    abortMultipartUpload,
    headObject,
    deleteObject,
    createDownloadUrl
  });
}
