/**
 * Render queue health and SLO evaluator.
 *
 * Produces readiness and alert facts from a bounded queue snapshot. No job
 * payload, user identifier, object key or media metadata is returned.
 */
const STATUSES = ["queued", "running", "succeeded", "failed", "cancelled"];
const NAME = /^[a-z][a-z0-9_.-]{0,79}$/;
export class RenderQueueHealthError extends Error {
  constructor(message, code = "RENDER_QUEUE_HEALTH_ERROR") { super(message); this.name = "RenderQueueHealthError"; this.code = code; }
}
function number(value, label) { if (!Number.isFinite(value) || value < 0) throw new TypeError(label + " must be a non-negative finite number."); return value; }
function integer(value, label, min = 0, max = Number.MAX_SAFE_INTEGER) { if (!Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(label + " is invalid."); return value; }
function name(value) { if (typeof value !== "string" || !NAME.test(value)) throw new TypeError("Health check name is invalid."); return value; }
export function createRenderQueueHealthEvaluator({ queueMetrics, workerMetrics, clock = () => Date.now(), thresholds = {} } = {}) {
  if (!queueMetrics || typeof queueMetrics.snapshot !== "function" || !workerMetrics || typeof workerMetrics.snapshot !== "function") throw new TypeError("Queue and worker metrics providers are required.");
  if (typeof clock !== "function") throw new TypeError("clock must be a function.");
  const limits = Object.freeze({
    maxQueued: integer(thresholds.maxQueued ?? 500, "maxQueued", 1, 1000000),
    maxOldestQueuedMs: integer(thresholds.maxOldestQueuedMs ?? 15 * 60 * 1000, "maxOldestQueuedMs", 1000, 7 * 86400000),
    maxFailureRatio: number(thresholds.maxFailureRatio ?? 0.15, "maxFailureRatio"),
    minHealthyWorkers: integer(thresholds.minHealthyWorkers ?? 1, "minHealthyWorkers", 0, 128),
    maxExpiredLeases: integer(thresholds.maxExpiredLeases ?? 0, "maxExpiredLeases", 0, 10000)
  });
  if (limits.maxFailureRatio > 1) throw new RangeError("maxFailureRatio cannot exceed one.");
  async function evaluate() {
    const [queue, workers] = await Promise.all([queueMetrics.snapshot(), workerMetrics.snapshot()]);
    if (!queue || !workers) throw new RenderQueueHealthError("Metrics providers returned an empty snapshot.", "INVALID_METRICS");
    const counts = {};
    for (const status of STATUSES) counts[status] = integer(queue.counts?.[status] ?? 0, "Queue count " + status, 0, 100000000);
    const total = STATUSES.reduce((sum, status) => sum + counts[status], 0);
    const completed = counts.succeeded + counts.failed;
    const failureRatio = completed === 0 ? 0 : counts.failed / completed;
    const oldestQueuedMs = number(queue.oldestQueuedMs ?? 0, "Oldest queued age");
    const expiredLeases = integer(queue.expiredLeases ?? 0, "Expired lease count", 0, 100000);
    const healthyWorkers = integer(workers.healthy ?? 0, "Healthy worker count", 0, 128);
    const registeredWorkers = integer(workers.registered ?? healthyWorkers, "Registered worker count", healthyWorkers, 128);
    const checks = [
      { name: "queue_depth", ok: counts.queued <= limits.maxQueued, actual: counts.queued, limit: limits.maxQueued },
      { name: "queue_age", ok: oldestQueuedMs <= limits.maxOldestQueuedMs, actual: oldestQueuedMs, limit: limits.maxOldestQueuedMs },
      { name: "failure_ratio", ok: failureRatio <= limits.maxFailureRatio, actual: failureRatio, limit: limits.maxFailureRatio },
      { name: "healthy_workers", ok: healthyWorkers >= limits.minHealthyWorkers, actual: healthyWorkers, limit: limits.minHealthyWorkers },
      { name: "expired_leases", ok: expiredLeases <= limits.maxExpiredLeases, actual: expiredLeases, limit: limits.maxExpiredLeases }
    ].map(item => Object.freeze(item));
    return Object.freeze({
      status: checks.every(item => item.ok) ? "healthy" : "degraded",
      evaluatedAt: new Date(clock()).toISOString(),
      totals: Object.freeze({ total, queued: counts.queued, running: counts.running, succeeded: counts.succeeded, failed: counts.failed, cancelled: counts.cancelled }),
      failureRatio, oldestQueuedMs, expiredLeases,
      workers: Object.freeze({ healthy: healthyWorkers, registered: registeredWorkers }),
      checks: Object.freeze(checks)
    });
  }
  return Object.freeze({ evaluate, thresholds: limits });
}
