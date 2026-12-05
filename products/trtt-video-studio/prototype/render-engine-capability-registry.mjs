/**
 * Render engine capability registry.
 *
 * Capabilities are reported by trusted worker bootstrap, never by browser
 * render requests. Registry entries are short-lived and scoped to a pool.
 */
const ID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;
const CODEC = /^[a-z0-9_.-]{2,32}$/;
const MAX_CAPABILITIES = 64;
export class RenderCapabilityError extends Error {
  constructor(message, code = "RENDER_CAPABILITY_ERROR") { super(message); this.name = "RenderCapabilityError"; this.code = code; }
}
function id(value, label) { if (typeof value !== "string" || !ID.test(value)) throw new TypeError(label + " is invalid."); return value; }
function strings(values, label) {
  if (!Array.isArray(values) || values.length < 1 || values.length > MAX_CAPABILITIES) throw new RangeError(label + " must contain one to 64 values.");
  const normalized = values.map(value => {
    if (typeof value !== "string" || !CODEC.test(value.toLowerCase())) throw new TypeError(label + " contains an invalid value.");
    return value.toLowerCase();
  });
  if (new Set(normalized).size !== normalized.length) throw new TypeError(label + " contains duplicates.");
  return Object.freeze(normalized.sort());
}
function integer(value, label, min, max) { if (!Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(label + " is outside the permitted range."); return value; }
export function createRenderCapabilityRegistry({ clock = () => Date.now(), ttlMs = 60000, maxWorkers = 1000 } = {}) {
  if (typeof clock !== "function") throw new TypeError("clock must be a function.");
  integer(ttlMs, "Capability TTL", 5000, 3600000);
  integer(maxWorkers, "Maximum workers", 1, 10000);
  const workers = new Map();
  function normalize(input) {
    return Object.freeze({
      workerId: id(input?.workerId, "Worker id"),
      pool: id(input?.pool, "Worker pool"),
      codecs: strings(input?.codecs, "Codecs"),
      containers: strings(input?.containers, "Containers"),
      maxWidth: integer(input?.maxWidth, "Maximum width", 16, 16384),
      maxHeight: integer(input?.maxHeight, "Maximum height", 16, 16384),
      maxFrameRate: integer(input?.maxFrameRate, "Maximum frame rate", 1, 240),
      gpu: input?.gpu === true,
      memoryBytes: integer(input?.memoryBytes, "Worker memory", 64 * 1024 ** 2, 256 * 1024 ** 3),
      reportedAt: new Date(clock()).toISOString(),
      expiresAt: new Date(clock() + ttlMs).toISOString()
    });
  }
  function report(input) {
    const capability = normalize(input);
    if (!workers.has(capability.workerId) && workers.size >= maxWorkers) throw new RenderCapabilityError("Worker registry capacity reached.", "REGISTRY_FULL");
    workers.set(capability.workerId, capability);
    return capability;
  }
  function heartbeat(workerId) {
    const key = id(workerId, "Worker id");
    const current = workers.get(key);
    if (!current) return null;
    const updated = Object.freeze({ ...current, reportedAt: new Date(clock()).toISOString(), expiresAt: new Date(clock() + ttlMs).toISOString() });
    workers.set(key, updated);
    return updated;
  }
  function remove(workerId) { return workers.delete(id(workerId, "Worker id")); }
  function prune() {
    const now = clock();
    const removed = [];
    for (const [workerId, capability] of workers) {
      if (Date.parse(capability.expiresAt) <= now) { workers.delete(workerId); removed.push(workerId); }
    }
    return Object.freeze(removed);
  }
  function list({ pool, includeExpired = false } = {}) {
    const now = clock();
    return Object.freeze([...workers.values()]
      .filter(item => pool === undefined || item.pool === pool)
      .filter(item => includeExpired || Date.parse(item.expiresAt) > now)
      .sort((a, b) => a.workerId.localeCompare(b.workerId)));
  }
  function supports(worker, requirements) {
    const requiredCodecs = requirements.codecs ?? [];
    const requiredContainers = requirements.containers ?? [];
    return (requirements.pool === undefined || worker.pool === requirements.pool) &&
      requiredCodecs.every(codec => worker.codecs.includes(codec.toLowerCase())) &&
      requiredContainers.every(format => worker.containers.includes(format.toLowerCase())) &&
      (requirements.width ?? 0) <= worker.maxWidth &&
      (requirements.height ?? 0) <= worker.maxHeight &&
      (requirements.frameRate ?? 0) <= worker.maxFrameRate &&
      (!requirements.gpu || worker.gpu === true) &&
      (requirements.memoryBytes ?? 0) <= worker.memoryBytes;
  }
  function findEligible(requirements = {}) {
    prune();
    return Object.freeze([...workers.values()].filter(worker => supports(worker, requirements))
      .sort((a, b) => Number(b.gpu) - Number(a.gpu) || a.workerId.localeCompare(b.workerId)));
  }
  return Object.freeze({ report, heartbeat, remove, prune, list, findEligible, get size() { return workers.size; } });
}
