import test from "node:test";
import assert from "node:assert/strict";
import {createWorkerHandler} from "../agent-bridge/worker.mjs";
import {EVENT_TYPE} from "../agent-bridge/protocol.mjs";
import {createQueueRecord} from "../scripts/kings_trigger_queue.mjs";

const event = {
  event_type:EVENT_TYPE,
  event_id:"evt-worker-20261202-001",
  task_id:"TRTT-20261202-WORKER",
  repository:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",
  issue_number:321,
  action:"START"
};
const task = {
  ...createQueueRecord({
    taskId:event.task_id,
    title:"Worker ingress contract fixture",
    ownerBrief:"Exercise the Worker-native ingress without Cloudflare resources.",
    macroStage:4,
    triggerId:4
  },{now:new Date("2026-12-02T00:00:00.000Z")}),
  issue_number:event.issue_number
};

function request(body=event, options={}) {
  return new Request("https://worker.test/v1/events", {
    method:"POST",
    headers:{
      "content-type":"application/json",
      "authorization":"Bearer ghs_test_installation_token_1234567890",
      ...(options.headers || {})
    },
    body:options.rawBody ?? JSON.stringify(body)
  });
}

function harness({claimResult="claimed", durableTask=task, runtimeStatus=202}={}) {
  const calls={github:0, claim:0, complete:0, fail:[], runtime:0, runtimeBody:null};
  const eventStore={
    async claim(){calls.claim++;return claimResult;},
    async complete(){calls.complete++;return "completed";},
    async fail(_id,reason){calls.fail.push(reason);return "failed";}
  };
  const handler=createWorkerHandler({
    githubFactory:({token})=>{assert.match(token,/^ghs_/);calls.github++;return {getIssue:async()=>({number:event.issue_number})};},
    taskStoreFactory:()=>({getTask:async()=>durableTask}),
    eventStoreFactory:()=>eventStore,
    clock:()=>new Date("2026-12-02T12:00:00.000Z").toISOString()
  });
  const env={
    TRTT_KING_DB:{prepare(){},batch(){}},
    KING_RUNTIME:{async fetch(req){calls.runtime++;calls.runtimeBody=await req.json();return new Response(null,{status:runtimeStatus});}}
  };
  return {handler,env,calls};
}

test("health endpoint reports liveness without claiming readiness", async()=>{
  const {handler}=harness();
  const response=await handler(new Request("https://worker.test/healthz"));
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{status:"alive",readiness:"not_checked"});
});

test("rejects missing bearer authentication before GitHub or D1 access",async()=>{
  const {handler,env,calls}=harness();
  const req=request(event,{headers:{authorization:""}});
  const response=await handler(req,env);
  assert.equal(response.status,401);
  assert.equal(calls.github,0);
  assert.equal(calls.claim,0);
});

test("fails closed when the private runtime binding is absent",async()=>{
  const {handler,env,calls}=harness();
  delete env.KING_RUNTIME;
  const response=await handler(request(),env);
  assert.equal(response.status,503);
  assert.equal(calls.github,0);
  assert.equal(calls.claim,0);
});

test("valid event is authenticated through GitHub Issue lookup and handed to private runtime",async()=>{
  const {handler,env,calls}=harness();
  const response=await handler(request(),env);
  assert.equal(response.status,202);
  assert.deepEqual(await response.json(),{
    status:"accepted",
    event_id:event.event_id,
    task_id:event.task_id,
    runtime_status:202
  });
  assert.equal(calls.github,1);
  assert.equal(calls.claim,1);
  assert.equal(calls.runtime,1);
  assert.equal(calls.complete,1);
  assert.equal(calls.fail.length,0);
  assert.deepEqual(calls.runtimeBody,{event,task});
});

test("completed duplicate event is suppressed before runtime handoff",async()=>{
  const {handler,env,calls}=harness({claimResult:"completed"});
  const response=await handler(request(),env);
  assert.equal(response.status,200);
  assert.equal((await response.json()).status,"duplicate_ignored");
  assert.equal(calls.runtime,0);
  assert.equal(calls.complete,0);
});

test("policy-rejected task is recorded as failed and never reaches runtime",async()=>{
  const {handler,env,calls}=harness({durableTask:{...task,requested_action:"merge"}});
  const response=await handler(request(),env);
  assert.equal(response.status,403);
  assert.deepEqual(calls.fail,["task_policy_rejected"]);
  assert.equal(calls.runtime,0);
});

test("runtime handoff failure records a failed attempt",async()=>{
  const {handler,env,calls}=harness({runtimeStatus:503});
  const response=await handler(request(),env);
  assert.equal(response.status,502);
  assert.deepEqual(calls.fail,["runtime_handoff_failed"]);
  assert.equal(calls.complete,0);
});

test("rejects oversized payloads before parsing",async()=>{
  const {handler,env,calls}=harness();
  const large=new Request("https://worker.test/v1/events",{
    method:"POST",
    headers:{
      "content-type":"application/json",
      "authorization":"Bearer ghs_test_installation_token_1234567890"
    },
    body:" ".repeat(65537)
  });
  const response=await handler(large,env);
  assert.equal(response.status,413);
  assert.equal(calls.github,0);
});
