/**
 * Media-ingest security gate.
 *
 * The upload API proves only that bytes reached private storage. This gate
 * separately checks the server-computed digest, media-container signature,
 * malware verdict, and bounded probe metadata before an asset can be promoted
 * into the creator-visible library. Scanner and probe adapters are injected;
 * this module does not claim that a MIME string or file extension proves a
 * media file is safe.
 */
const MAX_BYTES = 2 * 1024 * 1024 * 1024;
const MAX_DURATION_SECONDS = 4 * 60 * 60;
const MAX_DIMENSION = 16384;
const MAX_AUDIO_CHANNELS = 32;
const MAX_METADATA_KEYS = 40;
const HASH = /^[a-f0-9]{64}$/;
const SAFE_CODEC = /^[a-zA-Z0-9_.-]{1,64}$/;

export class MediaSecurityError extends Error {
  constructor(message, code = "MEDIA_SECURITY_REJECTED", options = {}) {
    super(message, options);
    this.name = "MediaSecurityError";
    this.code = code;
  }
}

function boundedString(value, label, max) {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new TypeError(label + " is invalid.");
  }
  return value.trim();
}

function safeInteger(value, label, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new RangeError(label + " is outside the permitted range.");
  }
  return value;
}

function safeDigest(value) {
  const digest = boundedString(value, "SHA-256 digest", 80).toLowerCase().replace(/^sha256:/, "");
  if (!HASH.test(digest)) throw new TypeError("A hexadecimal SHA-256 digest is required.");
  return digest;
}

function safeObjectKey(value) {
  const key = boundedString(value, "Object key", 512);
  if (key.startsWith("/") || key.includes("\\") ||
      key.split("/").some(part => !part || part === "." || part === "..")) {
    throw new TypeError("Object key is unsafe.");
  }
  return key;
}

function safeMime(value) {
  const mime = boundedString(value, "Content type", 160).toLowerCase();
  if (!/^(video|audio|image|text)\/[a-z0-9.+-]+$/.test(mime)) {
    throw new TypeError("Media content type is invalid.");
  }
  return mime;
}

function prefixBytes(value) {
  if (Buffer.isBuffer(value)) return value;
  if (value instanceof Uint8Array) return Buffer.from(value);
  throw new TypeError("Media signature inspector must return bytes.");
}

function hasBytes(buffer, offset, signature) {
  return buffer.length >= offset + signature.length &&
    signature.every((byte, index) => buffer[offset + index] === byte);
}

function detectContainer(bytes) {
  const b = prefixBytes(bytes);
  if (b.length < 12) return Object.freeze({ format: "unknown", confidence: "insufficient" });
  if (hasBytes(b, 0, [0x1a, 0x45, 0xdf, 0xa3])) return Object.freeze({ format: "webm", confidence: "signature" });
  if (b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WAVE") {
    return Object.freeze({ format: "wav", confidence: "signature" });
  }
  if (b.subarray(0, 3).toString("ascii") === "ID3" ||
      (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return Object.freeze({ format: "mpeg-audio", confidence: "signature" });
  if (b.subarray(0, 4).toString("ascii") === "fLaC") return Object.freeze({ format: "flac", confidence: "signature" });
  if (b.subarray(0, 4).toString("ascii") === "OggS") return Object.freeze({ format: "ogg", confidence: "signature" });
  if (b.subarray(0, 4).toString("ascii") === "ftyp" ||
      b.subarray(4, 8).toString("ascii") === "ftyp") return Object.freeze({ format: "iso-bmff", confidence: "signature" });
  if (hasBytes(b, 0, [0xff, 0xd8, 0xff])) return Object.freeze({ format: "jpeg", confidence: "signature" });
  if (hasBytes(b, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return Object.freeze({ format: "png", confidence: "signature" });
  if (b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP") {
    return Object.freeze({ format: "webp", confidence: "signature" });
  }
  if (b.subarray(0, 5).toString("ascii") === "%PDF-") return Object.freeze({ format: "pdf", confidence: "signature" });
  if (b.subarray(0, 2).toString("ascii") === "MZ") return Object.freeze({ format: "executable", confidence: "signature" });
  if (b.subarray(0, 4).toString("ascii") === "\u007fELF") return Object.freeze({ format: "executable", confidence: "signature" });
  return Object.freeze({ format: "unknown", confidence: "none" });
}

const MIME_FORMATS = Object.freeze({
  "video/mp4": new Set(["iso-bmff"]),
  "video/quicktime": new Set(["iso-bmff"]),
  "video/webm": new Set(["webm"]),
  "audio/mp4": new Set(["iso-bmff"]),
  "audio/mpeg": new Set(["mpeg-audio"]),
  "audio/wav": new Set(["wav"]),
  "audio/webm": new Set(["webm"]),
  "audio/aac": new Set(["mpeg-audio"]),
  "audio/ogg": new Set(["ogg"]),
  "audio/flac": new Set(["flac"]),
  "image/jpeg": new Set(["jpeg"]),
  "image/png": new Set(["png"]),
  "image/webp": new Set(["webp"])
});

function probeInteger(value, label, min, max) {
  try { return safeInteger(value, label, min, max); }
  catch (error) { throw new MediaSecurityError(label + " exceeds media-probe policy.", "MEDIA_PROBE_LIMIT_REJECTED", { cause: error }); }
}

function normalizeProbe(probe, declaredMime) {
  if (!probe || typeof probe !== "object" || Array.isArray(probe)) {
    throw new MediaSecurityError("Media probe returned an invalid result.", "INVALID_MEDIA_PROBE");
  }
  const format = boundedString(probe.format, "Probed format", 64).toLowerCase();
  const duration = probe.durationSeconds == null ? null : Number(probe.durationSeconds);
  if (duration !== null && (!Number.isFinite(duration) || duration <= 0 || duration > MAX_DURATION_SECONDS)) {
    throw new MediaSecurityError("Media duration exceeds policy.", "MEDIA_DURATION_REJECTED");
  }
  const width = probe.width == null ? null : probeInteger(probe.width, "Media width", 1, MAX_DIMENSION);
  const height = probe.height == null ? null : probeInteger(probe.height, "Media height", 1, MAX_DIMENSION);
  const frameRate = probe.frameRate == null ? null : Number(probe.frameRate);
  if (frameRate !== null && (!Number.isFinite(frameRate) || frameRate <= 0 || frameRate > 240)) {
    throw new MediaSecurityError("Media frame rate exceeds policy.", "MEDIA_FRAME_RATE_REJECTED");
  }
  const channels = probe.audioChannels == null ? null : probeInteger(probe.audioChannels, "Audio channel count", 1, MAX_AUDIO_CHANNELS);
  const sampleRate = probe.audioSampleRate == null ? null : probeInteger(probe.audioSampleRate, "Audio sample rate", 8000, 384000);
  const videoCodec = probe.videoCodec == null ? null : boundedString(probe.videoCodec, "Video codec", 64);
  const audioCodec = probe.audioCodec == null ? null : boundedString(probe.audioCodec, "Audio codec", 64);
  if (videoCodec && !SAFE_CODEC.test(videoCodec)) throw new MediaSecurityError("Video codec identifier is invalid.", "INVALID_MEDIA_PROBE");
  if (audioCodec && !SAFE_CODEC.test(audioCodec)) throw new MediaSecurityError("Audio codec identifier is invalid.", "INVALID_MEDIA_PROBE");
  const metadata = {};
  const rawMetadata = probe.metadata ?? {};
  if (!rawMetadata || typeof rawMetadata !== "object" || Array.isArray(rawMetadata) ||
      Object.keys(rawMetadata).length > MAX_METADATA_KEYS) {
    throw new MediaSecurityError("Media metadata exceeds policy.", "MEDIA_METADATA_REJECTED");
  }
  for (const [key, value] of Object.entries(rawMetadata)) {
    if (!/^[a-z][a-z0-9_.-]{0,47}$/i.test(key) || typeof value !== "string" || value.length > 256) {
      throw new MediaSecurityError("Media metadata contains an invalid field.", "MEDIA_METADATA_REJECTED");
    }
    if (/(location|gps|author|artist|comment|description|title|serial|device|camera|owner|email|phone)/i.test(key)) continue;
    metadata[key] = value;
  }
  return Object.freeze({
    format, durationSeconds: duration, width, height, frameRate,
    audioChannels: channels, audioSampleRate: sampleRate,
    videoCodec, audioCodec, metadata: Object.freeze(metadata)
  });
}

function requireAdapter(adapter, methods, label) {
  if (!adapter || methods.some(method => typeof adapter[method] !== "function")) {
    throw new TypeError(label + " adapter is incomplete.");
  }
}

async function withTimeout(promise, timeoutMs, label, signal) {
  let timer;
  let abortHandler;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new MediaSecurityError(label + " timed out.", "MEDIA_INSPECTION_TIMEOUT")), timeoutMs);
  });
  const aborted = new Promise((_, reject) => {
    if (!signal) return;
    if (signal.aborted) reject(new MediaSecurityError(label + " was cancelled.", "MEDIA_INSPECTION_CANCELLED"));
    else {
      abortHandler = () => reject(new MediaSecurityError(label + " was cancelled.", "MEDIA_INSPECTION_CANCELLED"));
      signal.addEventListener("abort", abortHandler, { once: true });
    }
  });
  try {
    return await Promise.race([promise, timeout, aborted]);
  } finally {
    clearTimeout(timer);
    if (abortHandler) signal.removeEventListener("abort", abortHandler);
  }
}

/**
 * A scanner returns { verdict: 'clean'|'infected'|'unknown', engine, signature }.
 * Unknown verdicts, unavailable scanners and malformed responses fail closed.
 * A media probe returns a bounded JSON description and a prefix byte sample.
 */
export function createMediaSecurityPipeline({
  scanner,
  probe,
  quarantine,
  clock = () => Date.now(),
  scanTimeoutMs = 30000,
  probeTimeoutMs = 30000,
  requireScanner = true,
  requireProbe = true,
  allowedFormats = [...new Set(Object.values(MIME_FORMATS).flatMap(formats => [...formats]))]
} = {}) {
  requireAdapter(scanner, ["scan"], "Malware scanner");
  requireAdapter(probe, ["inspect", "readPrefix"], "Media probe");
  requireAdapter(quarantine, ["moveToQuarantine"], "Quarantine storage");
  if (typeof clock !== "function") throw new TypeError("clock must be a function.");
  for (const [value, label] of [[scanTimeoutMs, "Scan timeout"], [probeTimeoutMs, "Probe timeout"]]) {
    safeInteger(value, label, 100, 300000);
  }
  if (typeof requireScanner !== "boolean" || typeof requireProbe !== "boolean") {
    throw new TypeError("Security requirements must be boolean.");
  }
  const allowed = new Set(allowedFormats);
  if (!allowed.size || [...allowed].some(value => typeof value !== "string" || !/^[a-z0-9-]{2,32}$/.test(value))) {
    throw new TypeError("Allowed media formats are invalid.");
  }

  async function inspect(input, { signal } = {}) {
    const objectKey = safeObjectKey(input?.objectKey);
    const tenantId = boundedString(input?.tenantId, "Tenant id", 128);
    const projectId = boundedString(input?.projectId, "Project id", 128);
    const declaredMime = safeMime(input?.contentType);
    const expectedSize = safeInteger(input?.size, "Media size", 1, MAX_BYTES);
    const expectedChecksum = safeDigest(input?.checksum);
    const head = input?.head;
    if (!head || head.size !== expectedSize || safeDigest(head.checksum) !== expectedChecksum) {
      throw new MediaSecurityError("Stored object integrity does not match the upload intent.", "MEDIA_INTEGRITY_MISMATCH");
    }

    let scannerResult;
    try {
      scannerResult = await withTimeout(
        Promise.resolve().then(() => scanner.scan({ objectKey, tenantId, projectId, size: expectedSize, checksum: expectedChecksum, signal })),
        scanTimeoutMs, "Malware scan", signal
      );
    } catch (error) {
      if (requireScanner) throw new MediaSecurityError("Media could not pass the required malware scan.", "MALWARE_SCAN_UNAVAILABLE", { cause: error });
      scannerResult = { verdict: "unknown", engine: "unavailable" };
    }
    const verdict = scannerResult?.verdict;
    if (!["clean", "infected", "unknown"].includes(verdict)) {
      throw new MediaSecurityError("Malware scanner returned an invalid verdict.", "INVALID_MALWARE_VERDICT");
    }
    if (verdict === "infected") {
      const quarantineResult = await quarantine.moveToQuarantine({
        objectKey, tenantId, projectId, reason: "MALWARE_DETECTED",
        detectedAt: new Date(clock()).toISOString()
      });
      throw new MediaSecurityError("Media was quarantined by the malware scanner.", "MALWARE_DETECTED", {
        cause: quarantineResult ? undefined : new Error("Quarantine adapter returned no result.")
      });
    }
    if (verdict !== "clean" && requireScanner) {
      throw new MediaSecurityError("A clean malware verdict is required.", "MALWARE_VERDICT_UNKNOWN");
    }

    let prefix;
    let probeResult;
    try {
      [prefix, probeResult] = await withTimeout(Promise.all([
        probe.readPrefix({ objectKey, tenantId, projectId, maxBytes: 65536, signal }),
        probe.inspect({ objectKey, tenantId, projectId, size: expectedSize, signal })
      ]), probeTimeoutMs, "Media probe", signal);
    } catch (error) {
      if (requireProbe) throw new MediaSecurityError("Media could not pass the required format probe.", "MEDIA_PROBE_UNAVAILABLE", { cause: error });
      return Object.freeze({
        accepted: false, quarantined: false, status: "review_required",
        reason: "MEDIA_PROBE_UNAVAILABLE", checksum: expectedChecksum, size: expectedSize,
        malware: Object.freeze({ verdict, engine: scannerResult?.engine ?? "unknown" })
      });
    }
    const container = detectContainer(prefix);
    if (container.confidence !== "signature" || container.format === "executable" ||
        !allowed.has(container.format)) {
      await quarantine.moveToQuarantine({
        objectKey, tenantId, projectId, reason: "UNSUPPORTED_OR_DANGEROUS_CONTAINER",
        detectedAt: new Date(clock()).toISOString()
      });
      throw new MediaSecurityError("Media container signature is not permitted.", "MEDIA_CONTAINER_REJECTED");
    }
    const compatible = MIME_FORMATS[declaredMime];
    if (compatible && !compatible.has(container.format)) {
      await quarantine.moveToQuarantine({
        objectKey, tenantId, projectId, reason: "MIME_SIGNATURE_MISMATCH",
        detectedAt: new Date(clock()).toISOString()
      });
      throw new MediaSecurityError("Declared content type does not match the file signature.", "MEDIA_MIME_MISMATCH");
    }
    const normalized = normalizeProbe(probeResult, declaredMime);
    if (normalized.format !== container.format) {
      await quarantine.moveToQuarantine({
        objectKey, tenantId, projectId, reason: "PROBE_SIGNATURE_MISMATCH",
        detectedAt: new Date(clock()).toISOString()
      });
      throw new MediaSecurityError("Media probe and container signature disagree.", "MEDIA_PROBE_MISMATCH");
    }
    return Object.freeze({
      accepted: true, quarantined: false, status: "clean",
      objectKey, tenantId, projectId, checksum: expectedChecksum, size: expectedSize,
      contentType: declaredMime, container, malware: Object.freeze({
        verdict, engine: boundedString(scannerResult.engine ?? "unknown", "Scanner engine", 80),
        signature: scannerResult.signature == null ? null : boundedString(scannerResult.signature, "Malware signature", 120)
      }),
      media: normalized,
      inspectedAt: new Date(clock()).toISOString()
    });
  }

  return Object.freeze({ inspect });
}

export { detectContainer as detectMediaContainerSignature };
