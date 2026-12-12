import {EVENT_TYPE, REPOSITORY, validateEvent, validateQueuedTask} from "./protocol.mjs";
import {createD1EventStore} from "./d1-event-store.mjs";
import {createGitHubIssueTaskStore} from "./github-issue-task-store.mjs";
import {createGitHubRestClient} from "./github-rest-client.mjs";

const MAX_BODY_BYTES = 64 * 1024;
const MAX_CALLBACK_BODY_BYTES = 16 * 1024;
const EVENT_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$/;
const TASK_ID = /^TRTT-[0-9]{8}-[A-Z0-9-]{3,48}$/;
const SAFE_SUMMARY = /^[A-Za-z0-9_.:-]{1,160}$/;

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });
}

function bearerToken(request) {
  const value = request.headers.get("authorization") || "";
  const match = value.match(/^Bearer ([A-Za-z0-9_]+)$/);
  return match ? match[1] : null;
}

function callbackToken(request) {
  const value = request.headers.get("authorization") || "";
  const match = value.match(/^Bearer ([a-fA-F0-9]{64,})$/);
  return match ? match[1].toLowerCase() : null;
}

function constantTimeEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string" || left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index++) mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return mismatch === 0;
}

async function readJson(request, maxBytes) {
  if (!(request.headers.get("content-type") || "").toLowerCase().startsWith("application/json")) {
    return {error:jsonResponse(415, {error:"application/json is required"})};
  }
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > maxBytes) return {error:jsonResponse(413, {error:"request body too large"})};
  try {
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength > maxBytes) return {error:jsonResponse(413, {error:"request body too large"})};
    const raw = new TextDecoder("utf-8", {fatal:true}).decode(bytes);
    try { return {value:JSON.parse(raw)}; }
    catch { return {error:jsonResponse(400, {error:"invalid JSON"})}; }
  } catch {
    return {error:jsonResponse(400, {error:"request body is not valid UTF-8"})};
  }
}

/**
 * Cloudflare Worker-native ingress.
 *
 * Ingress authenticates the short-lived, repo-scoped GitHub App token by
 * reading the durable task Issue. The private runtime receives an attempt
 * number and must report its terminal result to the authenticated callback.
 * HTTP 202 from the runtime means accepted only; it never completes an attempt.
 */
export function createWorkerHandler({
  githubFactory = ({token}) => createGitHubRestClient({token}),
  taskStoreFactory = ({github}) => createGitHubIssueTaskStore({github}),
  eventStoreFactory = ({db, clock}) => createD1EventStore({db, clock}),
  clock = () => new Date().toISOString()
} = {}) {
  return async function handle(request, env = {}) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/healthz") {
      return jsonResponse(200, {status:"alive", readiness:"not_checked"});
    }

    if (request.method === "GET" && url.pathname === "/readyz") {
      let d1Ready = false;
      const requiredTables = ["tasks", "events", "execution_attempts", "checkpoints", "owner_approvals", "audit_log"];
      try {
        if (env.TRTT_KING_DB && typeof env.TRTT_KING_DB.prepare === "function") {
          const result = await env.TRTT_KING_DB.prepare(
            "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN (?, ?, ?, ?, ?, ?)"
          ).bind(...requiredTables).all();
          const found = new Set((result?.results || []).map(row => row.name));
          d1Ready = requiredTables.every(name => found.has(name));
        }
      } catch {
        d1Ready = false;
      }

      let runtimeReady = false;
      let executorReady = false;
      try {
        if (env.KING_RUNTIME && typeof env.KING_RUNTIME.fetch === "function") {
          const runtimeResponse = await env.KING_RUNTIME.fetch(new Request(
            "https://king-runtime.internal/healthz",
            {method:"GET", headers:{"cache-control":"no-store"}}
          ));
          let runtimeHealth = null;
          if (runtimeResponse?.ok) {
            try { runtimeHealth = await runtimeResponse.json(); } catch {}
          }
          runtimeReady = runtimeHealth?.status === "alive" && runtimeHealth?.readiness === "ready";
          executorReady = runtimeReady && runtimeHealth?.executor_configured === true;
        }
      } catch {
        runtimeReady = false;
        executorReady = false;
      }

      const ready = d1Ready && runtimeReady && executorReady;
      return jsonResponse(ready ? 200 : 503, {
        status:"alive",
        readiness:ready ? "ready" : "not_ready",
        components:{
          d1:d1Ready ? "ready" : "not_ready",
          private_runtime:runtimeReady ? "ready" : "not_ready",
          agent_executor:executorReady ? "configured" : "not_ready"
        }
      });
    }

    const callbackMatch = url.pathname.match(/^\/v1\/runtime\/events\/([A-Za-z0-9._:-]{8,128})\/(complete|fail)$/);
    if (request.method === "POST" && callbackMatch) {
      const [, eventId, outcome] = callbackMatch;
      if (!EVENT_ID.test(eventId)) return jsonResponse(400, {error:"invalid event ID"});
      const configuredSecret = env.KING_RUNTIME_CALLBACK_SECRET;
      const suppliedSecret = callbackToken(request);
      if (typeof configuredSecret !== "string" || !/^[a-fA-F0-9]{64,}$/.test(configuredSecret)) {
        return jsonResponse(503, {error:"runtime callback authentication is not configured"});
      }
      if (!suppliedSecret || !constantTimeEqual(suppliedSecret, configuredSecret.toLowerCase())) {
        return jsonResponse(401, {error:"runtime callback authentication failed"});
      }
      if (!env.TRTT_KING_DB || typeof env.TRTT_KING_DB.prepare !== "function" ||
          typeof env.TRTT_KING_DB.batch !== "function") {
        return jsonResponse(503, {error:"D1 binding is not configured"});
      }
      const parsed = await readJson(request, MAX_CALLBACK_BODY_BYTES);
      if (parsed.error) return parsed.error;
      const body = parsed.value;
      const expectedKeys = outcome === "complete"
        ? ["task_id", "attempt_number", "result_status"]
        : ["task_id", "attempt_number", "error_code"];
      if (!body || typeof body !== "object" || Array.isArray(body) ||
          Object.keys(body).some(key => !expectedKeys.includes(key)) ||
          expectedKeys.some(key => !Object.hasOwn(body, key))) {
        return jsonResponse(422, {error:"callback payload fields are invalid"});
      }
      if (typeof body.task_id !== "string" || !TASK_ID.test(body.task_id) ||
          !Number.isSafeInteger(body.attempt_number) || body.attempt_number < 1) {
        return jsonResponse(422, {error:"callback task or attempt identity is invalid"});
      }
      const summary = outcome === "complete" ? body.result_status : body.error_code;
      if (typeof summary !== "string" || !SAFE_SUMMARY.test(summary)) {
        return jsonResponse(422, {error:"callback result code is invalid"});
      }
      let eventStore;
      try { eventStore = eventStoreFactory({db:env.TRTT_KING_DB, clock}); }
      catch { return jsonResponse(503, {error:"D1 event store initialization failed"}); }
      try {
        const attempt = await eventStore.getAttempt(eventId, body.attempt_number);
        if (!attempt) return jsonResponse(404, {error:"execution attempt not found"});
        if (attempt.task_id !== body.task_id) return jsonResponse(403, {error:"callback task does not match the event"});
        if (attempt.status === "completed" && outcome === "complete") {
          return jsonResponse(200, {status:"duplicate_ignored", event_id:eventId, attempt_number:body.attempt_number});
        }
        if (attempt.status === "failed" && outcome === "fail") {
          return jsonResponse(200, {status:"duplicate_ignored", event_id:eventId, attempt_number:body.attempt_number});
        }
        if (attempt.status !== "claimed") return jsonResponse(409, {error:"callback attempt is no longer active"});
        const active = await eventStore.getActiveAttempt(eventId);
        if (!active || active.attempt_number !== body.attempt_number) return jsonResponse(409, {error:"callback attempt is stale"});
        if (outcome === "complete") {
          await eventStore.complete(eventId, {
            task_id:body.task_id,
            attempt_number:body.attempt_number,
            result_status:body.result_status
          });
          return jsonResponse(200, {status:"completed", event_id:eventId, attempt_number:body.attempt_number});
        }
        await eventStore.fail(eventId, body.error_code, body.attempt_number);
        return jsonResponse(200, {status:"failed", event_id:eventId, attempt_number:body.attempt_number});
      } catch {
        return jsonResponse(409, {error:"execution attempt could not transition; inspect durable attempt state"});
      }
    }

    if (request.method !== "POST" || url.pathname !== "/v1/events") {
      return jsonResponse(404, {error:"not found"});
    }
    const token = bearerToken(request);
    if (!token || token.length < 20) return jsonResponse(401, {error:"GitHub App installation bearer token required"});
    const parsed = await readJson(request, MAX_BODY_BYTES);
    if (parsed.error) return parsed.error;
    const event = parsed.value;
    const eventErrors = validateEvent(event);
    if (eventErrors.length) return jsonResponse(422, {error:"invalid event", details:eventErrors});

    if (!env.TRTT_KING_DB || typeof env.TRTT_KING_DB.prepare !== "function" ||
        typeof env.TRTT_KING_DB.batch !== "function") {
      return jsonResponse(503, {error:"D1 binding is not configured"});
    }
    if (!env.KING_RUNTIME || typeof env.KING_RUNTIME.fetch !== "function") {
      return jsonResponse(503, {error:"private runtime service binding is not configured"});
    }
    if (typeof env.KING_RUNTIME_INGRESS_SECRET !== "string" ||
        !/^[a-fA-F0-9]{64,}$/.test(env.KING_RUNTIME_INGRESS_SECRET)) {
      return jsonResponse(503, {error:"private runtime ingress authentication is not configured"});
    }

    let github, taskStore, eventStore, task;
    try {
      github = githubFactory({token});
      taskStore = taskStoreFactory({github});
      eventStore = eventStoreFactory({db:env.TRTT_KING_DB, clock});
      task = await taskStore.getTask({
        repository:REPOSITORY,
        issueNumber:event.issue_number,
        taskId:event.task_id
      });
    } catch {
      return jsonResponse(502, {error:"authenticated task lookup or D1 adapter initialization failed"});
    }

    let claim;
    try { claim = await eventStore.claim(event.event_id, {event, task}); }
    catch {
      return jsonResponse(503, {error:"D1 event claim failed"});
    }
    if (claim === "duplicate" || claim === "completed") {
      return jsonResponse(200, {status:"duplicate_ignored", event_id:event.event_id});
    }
    if (claim !== "claimed") {
      return jsonResponse(409, {error:"event is already being processed", event_id:event.event_id});
    }

    let attempt;
    try { attempt = await eventStore.getActiveAttempt(event.event_id); }
    catch { return jsonResponse(503, {error:"D1 execution attempt lookup failed"}); }
    if (!attempt || attempt.task_id !== event.task_id || !Number.isSafeInteger(attempt.attempt_number)) {
      return jsonResponse(409, {error:"claimed execution attempt could not be verified"});
    }

    const taskErrors = validateQueuedTask(task, event);
    if (taskErrors.length) {
      try { await eventStore.fail(event.event_id, "task_policy_rejected", attempt.attempt_number); } catch {}
      return jsonResponse(403, {error:"task rejected by policy", details:taskErrors});
    }

    try {
      const runtimeResponse = await env.KING_RUNTIME.fetch(new Request(
        "https://king-runtime.internal/v1/execute",
        {
          method:"POST",
          headers:{"content-type":"application/json", "cache-control":"no-store",
            "authorization":"Bearer " + env.KING_RUNTIME_INGRESS_SECRET},
          body:JSON.stringify({event, task, attempt:{attempt_number:attempt.attempt_number}})
        }
      ));
      if (!runtimeResponse || runtimeResponse.status !== 202) {
        throw new Error("private runtime did not return 202 Accepted");
      }
      let runtimeResult = null;
      try { runtimeResult = await runtimeResponse.json(); } catch {}
      if (runtimeResult?.execution_status === "completed") {
        return jsonResponse(200, {
          status:"completed", execution_status:"completed",
          event_id:event.event_id, task_id:event.task_id,
          attempt_number:attempt.attempt_number
        });
      }
      if (runtimeResult?.execution_status === "failed") {
        return jsonResponse(200, {
          status:"failed", execution_status:"failed",
          event_id:event.event_id, task_id:event.task_id,
          attempt_number:attempt.attempt_number, error_code:"execution_failed"
        });
      }
      return jsonResponse(202, {
        status:"accepted",
        execution_status:"pending",
        event_id:event.event_id,
        task_id:event.task_id,
        attempt_number:attempt.attempt_number,
        runtime_status:202
      });
    } catch {
      try { await eventStore.fail(event.event_id, "runtime_handoff_failed", attempt.attempt_number); } catch {}
      return jsonResponse(502, {error:"private runtime handoff failed; inspect D1 attempt state"});
    }
  };
}

const fetchHandler = createWorkerHandler();

export default {fetch:fetchHandler};
