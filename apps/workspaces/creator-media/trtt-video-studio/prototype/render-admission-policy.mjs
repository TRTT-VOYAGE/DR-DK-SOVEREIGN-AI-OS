/**
 * Deterministic render admission and resource-budget policy.
 *
 * Plans are supplied by a trusted server-side entitlement resolver. This
 * module never accepts a plan name from the browser as proof of entitlement.
 * Estimates are conservative admission hints, not cloud billing quotations.
 */
const PLAN_LIMITS = Object.freeze({
  free: Object.freeze({ maxDurationSeconds: 180, maxWidth: 1920, maxHeight: 1080, maxFps: 30, maxPixels: 2073600, maxConcurrent: 1, maxSourceBytes: 2 * 1024 ** 3, maxOutputBytes: 512 * 1024 ** 2, maxBitrate: 12000000, codecs: ["h264", "aac", "vp9", "opus"] }),
  creator: Object.freeze({ maxDurationSeconds: 900, maxWidth: 3840, maxHeight: 2160, maxFps: 60, maxPixels: 8294400, maxConcurrent: 2, maxSourceBytes: 10 * 1024 ** 3, maxOutputBytes: 4 * 1024 ** 3, maxBitrate: 40000000, codecs: ["h264", "hevc", "vp9", "av1", "aac", "opus"] }),
  studio: Object.freeze({ maxDurationSeconds: 3600, maxWidth: 7680, maxHeight: 4320, maxFps: 120, maxPixels: 33177600, maxConcurrent: 5, maxSourceBytes: 50 * 1024 ** 3, maxOutputBytes: 20 * 1024 ** 3, maxBitrate: 120000000, codecs: ["h264", "hevc", "av1", "prores", "aac", "opus", "pcm_s16le"] }),
  enterprise: Object.freeze({ maxDurationSeconds: 14400, maxWidth: 8192, maxHeight: 8192, maxFps: 120, maxPixels: 67108864, maxConcurrent: 20, maxSourceBytes: 200 * 1024 ** 3, maxOutputBytes: 100 * 1024 ** 3, maxBitrate: 250000000, codecs: ["h264", "hevc", "av1", "prores", "aac", "opus", "pcm_s16le"] })
});
const RESOLUTIONS = Object.freeze({
  "480p": Object.freeze({ width: 854, height: 480 }),
  "720p": Object.freeze({ width: 1280, height: 720 }),
  "1080p": Object.freeze({ width: 1920, height: 1080 }),
  "1440p": Object.freeze({ width: 2560, height: 1440 }),
  "2160p": Object.freeze({ width: 3840, height: 2160 }),
  "4320p": Object.freeze({ width: 7680, height: 4320 })
});
const CODEC_ALIASES = Object.freeze({ avc: "h264", avc1: "h264", h265: "hevc", vp09: "vp9", av01: "av1", mp4a: "aac" });

export class RenderAdmissionError extends Error {
  constructor(message, code = "RENDER_ADMISSION_REJECTED", details = {}) {
    super(message);
    this.name = "RenderAdmissionError";
    this.code = code;
    this.details = Object.freeze({ ...details });
  }
}
function integer(value, label, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(label + " is outside the permitted range.");
  return value;
}
function normalizedCodec(value, label) {
  if (typeof value !== "string" || !/^[a-z0-9_.-]{2,32}$/i.test(value)) throw new TypeError(label + " is invalid.");
  const codec = value.toLowerCase();
  return CODEC_ALIASES[codec] ?? codec;
}
function roundBytes(value) { return Math.ceil(value / (1024 * 1024)) * 1024 * 1024; }
function dimensions(input, limits) {
  let width = input.width;
  let height = input.height;
  if (input.resolution !== undefined) {
    const preset = RESOLUTIONS[input.resolution];
    if (!preset) throw new TypeError("Unknown render resolution preset.");
    width = preset.width;
    height = preset.height;
  }
  integer(width, "Output width", 16, limits.maxWidth);
  integer(height, "Output height", 16, limits.maxHeight);
  if (width * height > limits.maxPixels) throw new RenderAdmissionError("Output pixel count exceeds the plan limit.", "PIXEL_BUDGET_EXCEEDED");
  return { width, height };
}
function bitrateEstimate({ width, height, fps, codec, quality }) {
  const codecFactor = ({ h264: 0.12, hevc: 0.085, av1: 0.07, vp9: 0.09, prores: 0.65 })[codec] ?? 0.12;
  const qualityFactor = ({ draft: 0.65, standard: 1, high: 1.35, maximum: 1.8 })[quality] ?? 1;
  return Math.ceil(width * height * fps * codecFactor * qualityFactor);
}
export function getRenderPlanLimits(plan) {
  if (typeof plan !== "string" || !Object.hasOwn(PLAN_LIMITS, plan)) throw new RenderAdmissionError("No trusted render entitlement is available.", "PLAN_NOT_ENTITLED");
  return PLAN_LIMITS[plan];
}
export function estimateRenderResources(input) {
  const duration = Number(input.durationSeconds);
  if (!Number.isFinite(duration) || duration <= 0 || duration > 24 * 60 * 60) throw new RangeError("Render duration is invalid.");
  const width = integer(input.width, "Output width", 16, 16384);
  const height = integer(input.height, "Output height", 16, 16384);
  const fps = Number(input.frameRate);
  if (!Number.isFinite(fps) || fps <= 0 || fps > 240) throw new RangeError("Frame rate is invalid.");
  const videoCodec = normalizedCodec(input.videoCodec, "Video codec");
  const audioBitrate = integer(input.audioBitrate ?? 192000, "Audio bitrate", 32000, 1536000);
  const bitrate = input.videoBitrate == null ? bitrateEstimate({
    width, height, fps, codec: videoCodec, quality: input.quality ?? "standard"
  }) : integer(input.videoBitrate, "Video bitrate", 64000, 500000000);
  const rawBytes = Math.ceil((bitrate + audioBitrate) * duration / 8);
  const outputBytes = roundBytes(rawBytes * 1.08);
  const frameCount = Math.ceil(duration * fps);
  const pixelFrames = width * height * frameCount;
  const complexityUnits = Math.ceil(pixelFrames / 1_000_000 + duration * 4 + bitrate / 1_000_000);
  return Object.freeze({
    durationSeconds: duration, width, height, frameRate: fps,
    videoCodec, audioBitrate, estimatedVideoBitrate: bitrate,
    estimatedOutputBytes: outputBytes, frameCount,
    pixelFrames, complexityUnits,
    estimatedTemporaryBytes: roundBytes(outputBytes * 1.6)
  });
}
export function createRenderAdmissionPolicy({ entitlementResolver, usageResolver, reservationAdapter, clock = () => Date.now() } = {}) {
  if (typeof entitlementResolver !== "function" || typeof usageResolver !== "function") throw new TypeError("Trusted entitlement and usage resolvers are required.");
  if (!reservationAdapter || ["reserve", "release"].some(name => typeof reservationAdapter[name] !== "function")) throw new TypeError("Render reservation adapter is incomplete.");
  if (typeof clock !== "function") throw new TypeError("clock must be a function.");
  async function evaluate({ principal, projectId, request }) {
    if (!principal || principal.verified !== true || typeof principal.tenantId !== "string" || typeof principal.subject !== "string") {
      throw new RenderAdmissionError("A verified tenant principal is required.", "UNAUTHENTICATED");
    }
    if (typeof projectId !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(projectId)) throw new TypeError("Project id is invalid.");
    const entitlement = await entitlementResolver({ tenantId: principal.tenantId, subject: principal.subject });
    const plan = entitlement?.plan;
    const limits = getRenderPlanLimits(plan);
    const usage = await usageResolver({ tenantId: principal.tenantId, projectId, at: new Date(clock()).toISOString() });
    if (!usage || !Number.isSafeInteger(usage.activeRenders) || usage.activeRenders < 0 ||
        !Number.isSafeInteger(usage.sourceBytes) || usage.sourceBytes < 0) throw new TypeError("Usage resolver returned invalid counters.");
    const size = dimensions(request, limits);
    const resources = estimateRenderResources({
      ...size, durationSeconds: request.durationSeconds,
      frameRate: request.frameRate, videoCodec: request.videoCodec,
      audioBitrate: request.audioBitrate, videoBitrate: request.videoBitrate,
      quality: request.quality
    });
    const sourceBytes = integer(request.sourceBytes, "Source bytes", 1, limits.maxSourceBytes);
    if (resources.durationSeconds > limits.maxDurationSeconds) throw new RenderAdmissionError("Render duration exceeds plan limits.", "DURATION_BUDGET_EXCEEDED");
    if (resources.frameRate > limits.maxFps) throw new RenderAdmissionError("Frame rate exceeds plan limits.", "FRAME_RATE_BUDGET_EXCEEDED");
    if (!limits.codecs.includes(resources.videoCodec)) throw new RenderAdmissionError("Video codec is not available on this plan.", "CODEC_NOT_ENTITLED");
    if (resources.estimatedOutputBytes > limits.maxOutputBytes) throw new RenderAdmissionError("Estimated output size exceeds plan limits.", "OUTPUT_BUDGET_EXCEEDED");
    if (sourceBytes + usage.sourceBytes > limits.maxSourceBytes) throw new RenderAdmissionError("Tenant source-media quota would be exceeded.", "SOURCE_QUOTA_EXCEEDED");
    if (usage.activeRenders >= limits.maxConcurrent) throw new RenderAdmissionError("Concurrent render limit reached.", "CONCURRENCY_LIMIT_REACHED", { activeRenders: usage.activeRenders, maxConcurrent: limits.maxConcurrent });
    if (resources.estimatedVideoBitrate > limits.maxBitrate) throw new RenderAdmissionError("Estimated bitrate exceeds plan limits.", "BITRATE_BUDGET_EXCEEDED");
    return Object.freeze({
      allowed: true, plan, limits, resources, sourceBytes,
      tenantId: principal.tenantId, projectId,
      evaluatedAt: new Date(clock()).toISOString()
    });
  }
  async function reserve(input) {
    const decision = await evaluate(input);
    const reservation = await reservationAdapter.reserve({
      tenantId: decision.tenantId, projectId: decision.projectId,
      subject: input.principal.subject, plan: decision.plan,
      complexityUnits: decision.resources.complexityUnits,
      estimatedOutputBytes: decision.resources.estimatedOutputBytes,
      expiresAt: new Date(clock() + 15 * 60 * 1000).toISOString()
    });
    if (!reservation || typeof reservation.id !== "string" || !reservation.id) throw new Error("Render reservation adapter returned an invalid reservation.");
    return Object.freeze({ ...decision, reservationId: reservation.id });
  }
  async function release({ principal, reservationId, reason = "cancelled" }) {
    if (!principal || principal.verified !== true) throw new RenderAdmissionError("A verified principal is required.", "UNAUTHENTICATED");
    if (typeof reservationId !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(reservationId)) throw new TypeError("Reservation id is invalid.");
    return reservationAdapter.release({
      tenantId: principal.tenantId, reservationId,
      reason: String(reason).replace(/[^A-Za-z0-9_. -]/g, "").slice(0, 80),
      releasedAt: new Date(clock()).toISOString()
    });
  }
  return Object.freeze({ evaluate, reserve, release });
}
