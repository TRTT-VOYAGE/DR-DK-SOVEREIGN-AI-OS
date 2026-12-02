import test from "node:test";
import assert from "node:assert/strict";
import {createAgentBridgeServer} from "../agent-bridge/server.mjs";
import {EVENT_TYPE, signPayload, validateEvent, validateQueuedTask, verifySignature} from "../agent-bridge/protocol.mjs";

const secret = "test-only-bridge-secret-with-at-least-32-bytes";
const now = 1_798_800_000_000;
const event = {event_type:EVENT_TYPE,event_id:"evt-20261202-000001",task_id:"TRTT-20261202-BRIDGE",repository:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",issue_number:123,action:"START"};
const task = {task_id:event.task_id,repository:event.repository,status:"queued",requested_action:"write_scoped_files",risk_tier:"low",approval_required:false,approval_status:"not_required",read_scope:["docs"],write_scope:["agent-bridge","tests"],branch:"feature/bridge-test"};

test("accepts a correctly signed event within replay window", () => {
  const timestamp=String(Math.floor(now/1000)), raw=JSON.stringify(event);
  assert.deepEqual(verifySignature({secret,timestamp,signature:signPayload(secret,timestamp,raw),rawBody:raw,now}),{ok:true});
});

test("rejects stale signed events", () => {
  const timestamp=String(Math.floor(now/1000)-301), raw=JSON.stringify(event);
  assert.equal(verifySignature({secret,timestamp,signature:signPayload(secret,timestamp,raw),rawBody:raw,now}).ok,false);
});

test("rejects signature tampering and missing production secret", () => {
  const timestamp=String(Math.floor(now/1000)), raw=JSON.stringify(event);
  assert.equal(verifySignature({secret,timestamp,signature:"sha256="+"0".repeat(64),rawBody:raw,now}).ok,false);
  assert.equal(verifySignature({secret:"short",timestamp,signature:"",rawBody:raw,now}).ok,false);
});

test("rejects unexpected event fields and cross-repository events", () => {
  assert.ok(validateEvent({...event,extra:"no"}).length);
  assert.ok(validateEvent({...event,repository:"OTHER/repo"}).length);
});

test("rejects protected actions, unsafe paths and non-feature branches", () => {
  assert.ok(validateQueuedTask({...task,requested_action:"merge"},event).length);
  assert.ok(validateQueuedTask({...task,write_scope:["../outside"]},event).length);
  assert.ok(validateQueuedTask({...task,branch:"main"},event).length);
});

test("rejects unsafe feature branch segments and empty write scopes", () => {
  assert.ok(validateQueuedTask({...task,branch:"feature/../main"},event).length);
  assert.ok(validateQueuedTask({...task,write_scope:[]},event).length);
});

test("VERIFY events cannot execute write actions and approval status must be consistent", () => {
  assert.ok(validateQueuedTask(task,{...event,action:"VERIFY"}).length);
  assert.ok(validateQueuedTask({...task,approval_status:"approved"},event).length);
});

test("requires explicit approval evidence for gated tasks", () => {
  assert.ok(validateQueuedTask({...task,risk_tier:"high",approval_required:true,approval_status:"pending"},event).length);
});

test("runs one task once and ignores a repeated event ID", async () => {
  const claims=new Set(), calls=[];
  const eventStore={
    async claim(id){if(claims.has(id)) return "duplicate";claims.add(id);return "claimed";},
    async complete(id){calls.push(["complete",id]);},
    async fail(id){calls.push(["fail",id]);}
  };
  const server=createAgentBridgeServer({
    secret,
    taskStore:{async getTask(){return task;}},
    eventStore,
    runtime:{async execute(input){calls.push(["execute",input.event.event_id]);return {accepted:true};}},
    clock:()=>now
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const address=server.address();
  try {
    const raw=JSON.stringify(event), timestamp=String(Math.floor(now/1000));
    const send=()=>fetch(`http://127.0.0.1:${address.port}/v1/events`,{method:"POST",headers:{"content-type":"application/json","x-trtt-timestamp":timestamp,"x-trtt-signature":signPayload(secret,timestamp,raw)},body:raw});
    const first=await send(), firstBody=await first.json();
    const second=await send(), secondBody=await second.json();
    assert.equal(first.status,202);
    assert.equal(firstBody.status,"accepted");
    assert.equal(second.status,200);
    assert.equal(secondBody.status,"duplicate_ignored");
    assert.equal(calls.filter(item=>item[0]==="execute").length,1);
  } finally { await new Promise(resolve=>server.close(resolve)); }
});

test("rejects invalid authentication before loading a task", async () => {
  let loaded=false;
  const server=createAgentBridgeServer({secret,taskStore:{async getTask(){loaded=true;return task;}},eventStore:{async claim(){return "claimed";},async complete(){},async fail(){}},runtime:{async execute(){}},clock:()=>now});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  try {
    const response=await fetch(`http://127.0.0.1:${server.address().port}/v1/events`,{method:"POST",body:JSON.stringify(event)});
    assert.equal(response.status,401);
    assert.equal(loaded,false);
  } finally { await new Promise(resolve=>server.close(resolve)); }
});
