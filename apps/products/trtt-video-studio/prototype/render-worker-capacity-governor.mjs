/**
 * Render worker capacity governor.
 *
 * Computes a conservative worker ceiling from injected host telemetry and
 * tenant entitlements. It does not read process metrics or provision GPUs.
 * Capacity leases are opaque and are always released by their owner.
 */
const MAX_WORKERS = 128;
const MAX_TENANTS = 10000;
const ID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;
export class RenderCapacityError extends Error {
  constructor(message, code = "RENDER_CAPACITY_ERROR") { super(message); this.name = "RenderCapacityError"; this.code = code; }
}
function integer(value, label, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(label + " is outside the permitted range.");
  return value;
}
function id(value, label) { if (typeof value !== "string" || !ID.test(value)) throw new TypeError(label + " is invalid."); return value; }
function finite(value, label, min, max) {
  if (!Number.isFinite(value) || value < min || value > max) throw new RangeError(label + " is outside the permitted range.");
  return value;
}
function normalizeTelemetry(input) {
  return Object.freeze({
    cpuUtilization: finite(input?.cpuUtilization, "CPU utilization", 0, 100),
    memoryUsedBytes: integer(input?.memoryUsedBytes, "Memory used bytes", 0, Number.MAX_SAFE_INTEGER),
    memoryTotalBytes: integer(input?.memoryTotalBytes, "Memory total bytes", 1, Number.MAX_SAFE_INTEGER),
    gpuUtilization: input?.gpuUtilization == null ? null : finite(input.gpuUtilization, "GPU utilization", 0, 100),
    gpuMemoryUsedBytes: input?.gpuMemoryUsedBytes == null ? null : integer(input.gpuMemoryUsedBytes, "GPU memory used", 0, Number.MAX_SAFE_INTEGER),
    gpuMemoryTotalBytes: input?.gpuMemoryTotalBytes == null ? null : integer(input.gpuMemoryTotalBytes, "GPU memory total", 1, Number.MAX_SAFE_INTEGER),
    sampledAt: new Date(input?.sampledAt).toISOString()
  });
}
export function createRenderCapacityGovernor({
  telemetryProvider, leaseRepository, clock = () => Date.now(),
  minWorkers = 1, maxWorkers = 8, memoryReserveRatio = 0.2,
  cpuSoftLimit = 75, cpuHardLimit = 92, gpuSoftLimit = 80,
  workerMemoryBytes = 768 * 1024 ** 2, tenantLimit = 2,
  sampleMaxAgeMs = 30000
} = {}) {
  if (!telemetryProvider || typeof telemetryProvider.sample !== "function") throw new TypeError("Host telemetry provider is required.");
  if (!leaseRepository || ["reserve", "release", "listActive", "expire"].some(name => typeof leaseRepository[name] !== "function")) throw new TypeError("Capacity lease repository is incomplete.");
  if (typeof clock !== "function") throw new TypeError("clock must be a function.");
  integer(minWorkers, "Minimum workers", 0, MAX_WORKERS);
  integer(maxWorkers, "Maximum workers", 1, MAX_WORKERS);
  if (minWorkers > maxWorkers) throw new RangeError("Minimum workers cannot exceed maximum workers.");
  finite(memoryReserveRatio, "Memory reserve ratio", 0.05, 0.8);
  finite(cpuSoftLimit, "CPU soft limit", 10, 99);
  finite(cpuHardLimit, "CPU hard limit", cpuSoftLimit + 1, 100);
  finite(gpuSoftLimit, "GPU soft limit", 10, 99);
  integer(workerMemoryBytes, "Worker memory estimate", 64 * 1024 ** 2, 32 * 1024 ** 3);
  integer(tenantLimit, "Tenant worker limit", 1, MAX_WORKERS);
  integer(sampleMaxAgeMs, "Telemetry freshness", 1000, 300000);
  let lastDecision = null;
  let lastSample = null;

  async function capacity() {
    const raw = await telemetryProvider.sample();
    const sample = normalizeTelemetry(raw);
    const age = clock() - Date.parse(sample.sampledAt);
    if (age < -5000 || age > sampleMaxAgeMs) throw new RenderCapacityError("Host telemetry is stale.", "STALE_TELEMETRY");
    if (sample.memoryUsedBytes > sample.memoryTotalBytes) throw new RenderCapacityError("Host memory telemetry is inconsistent.", "INVALID_TELEMETRY");
    const usableMemory = Math.floor(sample.memoryTotalBytes * (1 - memoryReserveRatio)) - sample.memoryUsedBytes;
    const memoryWorkers = Math.max(0, Math.floor(usableMemory / workerMemoryBytes));
    let target = Math.min(maxWorkers, memoryWorkers);
    if (sample.cpuUtilization >= cpuHardLimit) target = 0;
    else if (sample.cpuUtilization >= cpuSoftLimit) target = Math.floor(target / 2);
    if (sample.gpuUtilization != null && sample.gpuUtilization >= gpuSoftLimit) target = Math.min(target, Math.max(0, minWorkers));
    target = Math.max(Math.min(minWorkers, memoryWorkers), target);
    if (sample.cpuUtilization >= cpuHardLimit) target = 0;
    const active = await leaseRepository.listActive({ limit: MAX_WORKERS * 4 });
    if (!Array.isArray(active) || active.length > MAX_WORKERS * 4) throw new RenderCapacityError("Capacity lease repository returned an invalid snapshot.", "INVALID_LEASE_SNAPSHOT");
    const current = active.filter(item => item && item.expiresAt && Date.parse(item.expiresAt) > clock()).length;
    const decision = Object.freeze({
      targetWorkers: target,
      activeWorkers: current,
      availableSlots: Math.max(0, target - current),
      reason: target === 0 ? "HOST_PRESSURE" : target < maxWorkers ? "RESOURCE_BUDGET" : "NOMINAL",
      sampledAt: sample.sampledAt,
      telemetryAgeMs: Math.max(0, age)
    });
    lastSample = sample;
    lastDecision = decision;
    return decision;
  }

  async function reserve({ tenantId, workerId, estimatedMemoryBytes = workerMemoryBytes, ttlMs = 120000 } = {}) {
    const tenant = id(tenantId, "Tenant id");
    const worker = id(workerId, "Worker id");
    integer(estimatedMemoryBytes, "Estimated memory", 64 * 1024 ** 2, 32 * 1024 ** 3);
    integer(ttlMs, "Capacity lease TTL", 1000, 3600000);
    const decision = await capacity();
    if (decision.availableSlots < 1) throw new RenderCapacityError("No render worker capacity is currently available.", "CAPACITY_EXHAUSTED");
    const active = await leaseRepository.listActive({ tenantId: tenant, limit: tenantLimit + 1 });
    if (active.filter(item => item.tenantId === tenant).length >= tenantLimit) throw new RenderCapacityError("Tenant worker concurrency limit reached.", "TENANT_CAPACITY_EXHAUSTED");
    const lease = await leaseRepository.reserve({
      tenantId: tenant, workerId: worker, estimatedMemoryBytes,
      expiresAt: new Date(clock() + ttlMs).toISOString()
    });
    if (!lease || typeof lease.id !== "string" || !lease.id) throw new RenderCapacityError("Capacity repository returned an invalid lease.", "INVALID_CAPACITY_LEASE");
    return Object.freeze({ ...lease, tenantId: tenant, workerId: worker });
  }
  async function release({ tenantId, leaseId, workerId }) {
    const tenant = id(tenantId, "Tenant id");
    const lease = id(leaseId, "Capacity lease id");
    const worker = id(workerId, "Worker id");
    return leaseRepository.release({ tenantId: tenant, leaseId: lease, workerId: worker, releasedAt: new Date(clock()).toISOString() });
  }
  async function reconcile() {
    const expired = await leaseRepository.expire({ before: new Date(clock()).toISOString(), limit: MAX_WORKERS * 4 });
    if (!Array.isArray(expired)) throw new RenderCapacityError("Capacity lease expiry returned an invalid result.");
    const decision = await capacity();
    return Object.freeze({ expired: expired.length, ...decision });
  }
  return Object.freeze({ capacity, reserve, release, reconcile, get lastDecision() { return lastDecision; }, get lastSample() { return lastSample; } });
}
