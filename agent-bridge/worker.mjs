import {EVENT_TYPE, REPOSITORY, validateEvent, validateQueuedTask} from "./protocol.mjs";
import {createD1EventStore} from "./d1-event-store.mjs";
import {createGitHubIssueTaskStore} from "./github-issue-task-store.mjs";
import {createGitHubRestClient} from "./github-rest-client.mjs";

const MAX_BODY_BYTES = 64 * 1024;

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

/**
 * Cloudflare Worker-native ingress.
 *
 * The caller presents a short-lived GitHub App installation token scoped to
 * Issues: read on the single allowlisted repository. The token is validated
 * by the GitHub Issue lookup and is never persisted or returned. This Worker
 * uses a private Cloudflare Service Binding for runtime handoff; it has no
 * public runtime URL and performs no GitHub writes itself.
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
    if (request.method !== "POST" || url.pathname !== "/v1/events") {
      return jsonResponse(404, {error:"not found"});
    }
    if (!(request.headers.get("content-type") || "").toLowerCase().startsWith("application/json")) {
      return jsonResponse(415, {error:"application/json is required"});
    }
    const token = bearerToken(request);
    if (!token || token.length < 20) return jsonResponse(401, {error:"GitHub App installation bearer token required"});

    const declaredLength = Number(request.headers.get("content-length") || 0);
    if (declaredLength > MAX_BODY_BYTES) return jsonResponse(413, {error:"request body too large"});
    let rawBody;
    try {
      const bytes = await request.arrayBuffer();
      if (bytes.byteLength > MAX_BODY_BYTES) return jsonResponse(413, {error:"request body too large"});
      rawBody = new TextDecoder("utf-8", {fatal:true}).decode(bytes);
    } catch {
      return jsonResponse(400, {error:"request body is not valid UTF-8"});
    }

    let event;
    try { event = JSON.parse(rawBody); }
    catch { return jsonResponse(400, {error:"invalid JSON"}); }
    const eventErrors = validateEvent(event);
    if (eventErrors.length) return jsonResponse(422, {error:"invalid event", details:eventErrors});

    if (!env.TRTT_KING_DB || typeof env.TRTT_KING_DB.prepare !== "function" ||
        typeof env.TRTT_KING_DB.batch !== "function") {
      return jsonResponse(503, {error:"D1 binding is not configured"});
    }
    if (!env.KING_RUNTIME || typeof env.KING_RUNTIME.fetch !== "function") {
      return jsonResponse(503, {error:"private runtime service binding is not configured"});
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

    const taskErrors = validateQueuedTask(task, event);
    if (taskErrors.length) {
      try { await eventStore.fail(event.event_id, "task_policy_rejected"); } catch {}
      return jsonResponse(403, {error:"task rejected by policy", details:taskErrors});
    }

    try {
      const runtimeResponse = await env.KING_RUNTIME.fetch(new Request(
        "https://king-runtime.internal/v1/execute",
        {
          method:"POST",
          headers:{"content-type":"application/json", "cache-control":"no-store"},
          body:JSON.stringify({event, task})
        }
      ));
      if (!runtimeResponse || runtimeResponse.status !== 202) {
        throw new Error("private runtime did not return 202 Accepted");
      }
      await eventStore.complete(event.event_id, {
        task_id:event.task_id,
        result_status:"accepted_by_private_runtime"
      });
      return jsonResponse(202, {
        status:"accepted",
        event_id:event.event_id,
        task_id:event.task_id,
        runtime_status:202
      });
    } catch {
      try { await eventStore.fail(event.event_id, "runtime_handoff_failed"); } catch {}
      return jsonResponse(502, {error:"private runtime handoff failed; inspect D1 attempt state"});
    }
  };
}

const fetchHandler = createWorkerHandler();

export default {fetch:fetchHandler};
