import {createServer} from "node:http";
import {EVENT_TYPE, validateEvent, validateQueuedTask, verifySignature} from "./protocol.mjs";

const MAX_BODY_BYTES = 64 * 1024;

async function readBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw Object.assign(new Error("request body too large"), {statusCode:413});
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function respond(response, status, payload) {
  response.writeHead(status, {"content-type":"application/json; charset=utf-8", "cache-control":"no-store"});
  response.end(JSON.stringify(payload));
}

/**
 * Adapters are deliberately injected. The task is loaded before the event
 * claim so database-backed stores can atomically persist the task snapshot
 * required by the D1 event/task foreign key. Duplicate deliveries still do
 * only a read-only task lookup before the durable idempotency check.
 */
export function createAgentBridgeServer({secret, taskStore, eventStore, runtime, clock = () => Date.now()}) {
  if (!taskStore || typeof taskStore.getTask !== "function") throw new Error("taskStore.getTask adapter is required");
  if (!eventStore || typeof eventStore.claim !== "function" || typeof eventStore.complete !== "function" || typeof eventStore.fail !== "function") throw new Error("durable eventStore adapter is required");
  if (!runtime || typeof runtime.execute !== "function") throw new Error("agent runtime adapter is required");

  return createServer(async (request, response) => {
    if (request.method !== "POST" || request.url !== "/v1/events") return respond(response, 404, {error:"not found"});
    let rawBody;
    try { rawBody = await readBody(request); }
    catch (error) { return respond(response, error.statusCode || 400, {error:error.message}); }

    const auth = verifySignature({
      secret,
      timestamp:request.headers["x-trtt-timestamp"],
      signature:request.headers["x-trtt-signature"],
      rawBody,
      now:clock()
    });
    if (!auth.ok) return respond(response, 401, {error:auth.reason});

    let event;
    try { event = JSON.parse(rawBody); }
    catch { return respond(response, 400, {error:"invalid JSON"}); }
    const eventErrors = validateEvent(event);
    if (eventErrors.length) return respond(response, 422, {error:"invalid event", details:eventErrors});

    let task;
    try {
      task = await taskStore.getTask({repository:event.repository, issueNumber:event.issue_number, taskId:event.task_id});
    } catch {
      return respond(response, 502, {error:"durable task lookup failed"});
    }

    let claim;
    try { claim = await eventStore.claim(event.event_id, {event, task}); }
    catch { return respond(response, 503, {error:"event store unavailable"}); }
    if (claim === "duplicate" || claim === "completed") return respond(response, 200, {status:"duplicate_ignored", event_id:event.event_id});
    if (claim !== "claimed") return respond(response, 409, {error:"event is already being processed", event_id:event.event_id});

    try {
      const taskErrors = validateQueuedTask(task, event);
      if (taskErrors.length) {
        await eventStore.fail(event.event_id, "task_policy_rejected");
        return respond(response, 403, {error:"task rejected by policy", details:taskErrors});
      }
      const result = await runtime.execute({event, task});
      await eventStore.complete(event.event_id, {task_id:event.task_id, result_status:"submitted_to_runtime"});
      return respond(response, 202, {status:"accepted", event_id:event.event_id, task_id:event.task_id, runtime_result:result ?? null});
    } catch {
      await eventStore.fail(event.event_id, "adapter_execution_failed");
      return respond(response, 502, {error:"task handoff failed; inspect durable event and task records"});
    }
  });
}

export {EVENT_TYPE};
