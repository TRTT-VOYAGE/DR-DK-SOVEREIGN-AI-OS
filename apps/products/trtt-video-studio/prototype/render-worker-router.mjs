/**
 * Deterministic render-worker router.
 *
 * Resolves a render request against trusted worker capability reports and
 * server-side capacity facts. The router returns candidate worker IDs only;
 * the queue still owns atomic job claiming and tenant-scoped leases.
 */
import { RenderCapabilityError } from "./render-engine-capability-registry.mjs";
const ID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;
export class RenderRoutingError extends Error {
  constructor(message, code = "RENDER_ROUTING_ERROR", details = {}) { super(message); this.name = "RenderRoutingError"; this.code = code; this.details = Object.freeze({ ...details }); }
}
function id(value, label) { if (typeof value !== "string" || !ID.test(value)) throw new TypeError(label + " is invalid."); return value; }
function required(target, names, label) { if (!target || names.some(name => typeof target[name] !== "function")) throw new TypeError(label + " is incomplete."); }
export function createRenderWorkerRouter({ registry, capacityProvider, poolPolicy = () => "default", maxCandidates = 10 } = {}) {
  required(registry, ["findEligible", "list"], "Capability registry");
  if (!capacityProvider || typeof capacityProvider.available !== "function") throw new TypeError("Worker capacity provider is required.");
  if (typeof poolPolicy !== "function") throw new TypeError("poolPolicy must be a function.");
  if (!Number.isSafeInteger(maxCandidates) || maxCandidates < 1 || maxCandidates > 100) throw new RangeError("maxCandidates is invalid.");
  async function route({ job, requirements, tenantId }) {
    const tenant = id(tenantId, "Tenant id");
    if (!job || job.tenantId !== tenant) throw new RenderRoutingError("Render job tenant does not match routing context.", "TENANT_MISMATCH");
    id(job.id, "Job id");
    const pool = id(await poolPolicy({ tenantId: tenant, projectId: job.projectId, payload: job.payload }), "Worker pool");
    const eligible = registry.findEligible({ ...requirements, pool });
    if (!eligible.length) throw new RenderRoutingError("No worker advertises the required codecs, dimensions or hardware.", "NO_CAPABLE_WORKER");
    const candidates = [];
    for (const worker of eligible) {
      const capacity = await capacityProvider.available({ workerId: worker.workerId, tenantId: tenant });
      if (!capacity || capacity.available !== true || !Number.isSafeInteger(capacity.activeJobs) || capacity.activeJobs < 0) continue;
      candidates.push(Object.freeze({ workerId: worker.workerId, pool: worker.pool, gpu: worker.gpu, activeJobs: capacity.activeJobs }));
      if (candidates.length >= maxCandidates) break;
    }
    if (!candidates.length) throw new RenderRoutingError("Capable workers are currently at capacity.", "NO_AVAILABLE_WORKER");
    candidates.sort((a, b) => a.activeJobs - b.activeJobs || Number(b.gpu) - Number(a.gpu) || a.workerId.localeCompare(b.workerId));
    return Object.freeze({
      tenantId: tenant, jobId: job.id, pool,
      selected: candidates[0], candidates: Object.freeze(candidates)
    });
  }
  return Object.freeze({ route });
}
