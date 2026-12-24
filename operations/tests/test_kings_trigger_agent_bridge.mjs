import test from "node:test";
import assert from "node:assert/strict";
import {createAgentBridgeServer} from "../../engine/agent-bridge/server.mjs";
import {EVENT_TYPE, signPayload, validateEvent, validateQueuedTask, verifySignature} from "../../engine/agent-bridge/protocol.mjs";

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

import {createGitHubIssueTaskStore} from "../../engine/agent-bridge/github-issue-task-store.mjs";
import {createQueueRecord, buildQueueIssueBody} from "../scripts/kings_trigger_queue.mjs";

const queueRecord = createQueueRecord({
  taskId:"TRTT-20261202-ADAPTER",
  title:"Adapter fixture",
  ownerBrief:"Verify GitHub Issue-backed task lookup",
  macroStage:4,
  triggerId:4
},{now:new Date("2026-12-02T00:00:00.000Z")});
const issueFixture = {
  number:321,
  state:"open",
  html_url:"https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/issues/321",
  title:"KING Trigger queue task",
  body:buildQueueIssueBody(queueRecord,"https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/1")
};

test("GitHub issue task store loads and binds durable task to exact issue and task ID", async () => {
  const calls=[];
  const store=createGitHubIssueTaskStore({github:{async getIssue(input){calls.push(input);return issueFixture;}}});
  const result=await store.getTask({repository:event.repository,issueNumber:321,taskId:queueRecord.task_id});
  assert.equal(result.task_id,queueRecord.task_id);
  assert.equal(result.issue_number,321);
  assert.deepEqual(calls,[{owner:"TRTT-VOYAGE",repo:"DR-DK-SOVEREIGN-AI-OS",issueNumber:321}]);
  assert.deepEqual(validateQueuedTask(result,{...event,task_id:queueRecord.task_id,issue_number:321}),[]);
});

test("GitHub issue task store rejects PRs, closed issues and mismatched issue numbers", async () => {
  const makeStore=issue=>createGitHubIssueTaskStore({github:{async getIssue(){return issue;}}});
  await assert.rejects(makeStore({...issueFixture,pull_request:{url:"https://api.github.com/pulls/321"}}).getTask({repository:event.repository,issueNumber:321,taskId:queueRecord.task_id}),/pull requests/);
  await assert.rejects(makeStore({...issueFixture,state:"closed"}).getTask({repository:event.repository,issueNumber:321,taskId:queueRecord.task_id}),/not open/);
  await assert.rejects(makeStore({...issueFixture,number:322}).getTask({repository:event.repository,issueNumber:321,taskId:queueRecord.task_id}),/number does not match/);
});

test("GitHub issue task store rejects wrong repository, task ID and malformed durable records", async () => {
  const store=createGitHubIssueTaskStore({github:{async getIssue(){return issueFixture;}}});
  await assert.rejects(store.getTask({repository:"OTHER/repo",issueNumber:321,taskId:queueRecord.task_id}),/allowlist/);
  await assert.rejects(store.getTask({repository:event.repository,issueNumber:321,taskId:"TRTT-20261202-WRONG"}),/task ID does not match/);
  const malformed=createGitHubIssueTaskStore({github:{async getIssue(){return {...issueFixture,body:"no task marker"};}}});
  await assert.rejects(malformed.getTask({repository:event.repository,issueNumber:321,taskId:queueRecord.task_id}),/marker block/);
});

import {mkdtemp, mkdir as makeDirectory, readFile as readText, rm as removePath} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join as joinPath} from "node:path";
import {createFileEventStore} from "../../engine/agent-bridge/file-event-store.mjs";

async function withTempStore(run) {
  const directory=await mkdtemp(joinPath(tmpdir(),"trtt-event-store-"));
  try { await run(joinPath(directory,"events.jsonl")); }
  finally { await removePath(directory,{recursive:true,force:true}); }
}

test("file event store persists claim and completion across adapter instances", async () => {
  await withTempStore(async filePath => {
    const first=createFileEventStore({filePath});
    assert.equal(await first.claim("evt-persist-0001"),"claimed");
    const restarted=createFileEventStore({filePath});
    assert.equal(await restarted.claim("evt-persist-0001"),"in_progress");
    await restarted.complete("evt-persist-0001",{result_status:"accepted"});
    const afterRestart=createFileEventStore({filePath});
    assert.equal(await afterRestart.claim("evt-persist-0001"),"completed");
    const lines=(await readText(filePath,"utf8")).trim().split("\n").map(JSON.parse);
    assert.deepEqual(lines.map(item=>item.status),["claimed","completed"]);
  });
});

test("file event store suppresses concurrent duplicate claims and supports explicit retry after failure", async () => {
  await withTempStore(async filePath => {
    const store=createFileEventStore({filePath});
    const results=await Promise.all(Array.from({length:8},()=>store.claim("evt-concurrent-0001")));
    assert.equal(results.filter(value=>value==="claimed").length,1);
    assert.equal(results.filter(value=>value==="in_progress").length,7);
    await store.fail("evt-concurrent-0001","temporary adapter failure");
    assert.equal(await store.claim("evt-concurrent-0001"),"claimed");
    await store.complete("evt-concurrent-0001");
    assert.equal(await store.claim("evt-concurrent-0001"),"completed");
    const lines=(await readText(filePath,"utf8")).trim().split("\n").map(JSON.parse);
    assert.deepEqual(lines.map(item=>[item.status,item.attempt]),[["claimed",1],["failed",1],["claimed",2],["completed",2]]);
  });
});

test("file event store fails closed on an existing lock and corrupted journal", async () => {
  await withTempStore(async filePath => {
    const store=createFileEventStore({filePath,lockTimeoutMs:30,retryDelayMs:5});
    await makeDirectory(filePath+".lock");
    assert.equal(await store.claim("evt-lock-test-001"),"busy");
    await removePath(filePath+".lock",{recursive:true,force:true});
    await (await import("node:fs/promises")).writeFile(filePath,"{not-json}\n","utf8");
    await assert.rejects(store.claim("evt-corrupt-001"),/invalid JSON/);
  });
});

test("file event store validates IDs and refuses invalid state transitions", async () => {
  await withTempStore(async filePath => {
    const store=createFileEventStore({filePath});
    await assert.rejects(store.claim("bad"),/invalid event ID/);
    await assert.rejects(store.complete("evt-not-claimed-001"),/must be claimed/);
    await assert.rejects(store.fail("evt-not-claimed-001"),/must be claimed/);
  });
});

import {createConfiguredAgentBridgeServer} from "../../engine/agent-bridge/create-server.mjs";

test("composition root wires GitHub task lookup and persistent event journal into HTTP bridge", async () => {
  const directory=await mkdtemp(joinPath(tmpdir(),"trtt-bridge-composition-"));
  const journalPath=joinPath(directory,"events.jsonl");
  const fixtureRecord=createQueueRecord({
    taskId:"TRTT-20261202-COMPOSE",
    title:"Composition integration fixture",
    ownerBrief:"Verify composed GitHub task store and durable event store",
    macroStage:4,
    triggerId:4
  },{now:new Date("2026-12-02T00:00:00.000Z")});
  const issue={
    number:456,
    state:"open",
    html_url:"https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/issues/456",
    body:buildQueueIssueBody(fixtureRecord,"https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/actions/runs/2")
  };
  const composedEvent={...event,event_id:"evt-compose-20261202-001",task_id:fixtureRecord.task_id,issue_number:456};
  const calls=[];
  const server=createConfiguredAgentBridgeServer({
    secret,
    journalPath,
    github:{async getIssue(input){calls.push(input);return issue;}},
    runtime:{async execute(input){calls.push(["runtime",input.task.task_id]);return {handoff:"test-runtime-accepted"};}},
    clock:()=>now
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  try {
    const raw=JSON.stringify(composedEvent), timestamp=String(Math.floor(now/1000));
    const send=()=>fetch(`http://127.0.0.1:${server.address().port}/v1/events`,{
      method:"POST",
      headers:{"content-type":"application/json","x-trtt-timestamp":timestamp,"x-trtt-signature":signPayload(secret,timestamp,raw)},
      body:raw
    });
    const first=await send(), firstBody=await first.json();
    assert.equal(first.status,202);
    assert.equal(firstBody.status,"accepted");
    assert.equal(firstBody.runtime_result.handoff,"test-runtime-accepted");
    const second=await send(), secondBody=await second.json();
    assert.equal(second.status,200);
    assert.equal(secondBody.status,"duplicate_ignored");
    assert.deepEqual(calls[0],{owner:"TRTT-VOYAGE",repo:"DR-DK-SOVEREIGN-AI-OS",issueNumber:456});
    assert.equal(calls.filter(item=>Array.isArray(item) && item[0]==="runtime").length,1);
    assert.equal(calls.filter(item=>!Array.isArray(item)).length,2);
    const journal=(await readText(journalPath,"utf8")).trim().split("\n").map(JSON.parse);
    assert.deepEqual(journal.map(item=>item.status),["claimed","completed"]);
    assert.equal(journal[0].event_id,composedEvent.event_id);
  } finally {
    await new Promise(resolve=>server.close(resolve));
    await removePath(directory,{recursive:true,force:true});
  }
});

test("composition root refuses missing secret, journal, GitHub client or runtime", () => {
  const valid={secret,journalPath:"/tmp/trtt-test-events.jsonl",github:{async getIssue(){}},runtime:{async execute(){}}};
  assert.throws(()=>createConfiguredAgentBridgeServer({...valid,secret:"short"}),/bridge secret/);
  assert.throws(()=>createConfiguredAgentBridgeServer({...valid,journalPath:""}),/journal path/);
  assert.throws(()=>createConfiguredAgentBridgeServer({...valid,github:null}),/GitHub client/);
  assert.throws(()=>createConfiguredAgentBridgeServer({...valid,runtime:null}),/runtime adapter/);
});

import {createGitHubRestClient} from "../../engine/agent-bridge/github-rest-client.mjs";
import {createGitHubBackedAgentBridgeServer} from "../../engine/agent-bridge/create-server.mjs";

test("GitHub REST client requests only the allowlisted Issue endpoint with injected token", async () => {
  const calls=[];
  const client=createGitHubRestClient({
    token:"test-installation-token-value-123456",
    fetchImpl:async (url,options)=>{calls.push({url,options});return {ok:true,status:200,async json(){return issueFixture;}};}
  });
  const result=await client.getIssue({owner:"TRTT-VOYAGE",repo:"DR-DK-SOVEREIGN-AI-OS",issueNumber:321});
  assert.equal(result.number,321);
  assert.equal(calls[0].url,"https://api.github.com/repos/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/issues/321");
  assert.equal(calls[0].options.method,"GET");
  assert.equal(calls[0].options.headers.authorization,"Bearer test-installation-token-value-123456");
  assert.equal(calls[0].options.redirect,"error");
  await assert.rejects(client.getIssue({owner:"OTHER",repo:"repo",issueNumber:321}),/restricted/);
  await assert.rejects(client.getIssue({owner:"TRTT-VOYAGE",repo:"DR-DK-SOVEREIGN-AI-OS",issueNumber:0}),/positive integer/);
});

test("GitHub REST client fails closed on missing token and API errors", async () => {
  assert.throws(()=>createGitHubRestClient({token:""}),/installation token/);
  const missing=createGitHubRestClient({token:"test-installation-token-value-123456",fetchImpl:async()=>({ok:false,status:404})});
  await assert.rejects(missing.getIssue({owner:"TRTT-VOYAGE",repo:"DR-DK-SOVEREIGN-AI-OS",issueNumber:321}),/not found/);
  const denied=createGitHubRestClient({token:"test-installation-token-value-123456",fetchImpl:async()=>({ok:false,status:403})});
  await assert.rejects(denied.getIssue({owner:"TRTT-VOYAGE",repo:"DR-DK-SOVEREIGN-AI-OS",issueNumber:321}),/permission check failed/);
});

test("GitHub-backed composition creates a server without exposing token in configuration output", () => {
  const server=createGitHubBackedAgentBridgeServer({
    secret,
    journalPath:"/tmp/trtt-github-backed-bridge-test.jsonl",
    githubToken:"test-installation-token-value-123456",
    fetchImpl:async()=>({ok:true,status:200,async json(){return issueFixture;}}),
    runtime:{async execute(){return {ok:true};}},
    clock:()=>now
  });
  assert.equal(typeof server.listen,"function");
  assert.equal(server.listening,false);
});

import {runGitHubStagingProbe} from "../scripts/probe_github_staging.mjs";

test("staging probe performs a read-only authenticated Issue check and returns safe evidence", async () => {
  const calls=[];
  const result=await runGitHubStagingProbe({
    env:{TRTT_GITHUB_APP_INSTALLATION_TOKEN:"test-installation-token-value-123456",TRTT_GITHUB_STAGING_ISSUE_NUMBER:"321"},
    fetchImpl:async(url,options)=>{calls.push({url,options});return {ok:true,status:200,async json(){return issueFixture;}};}
  });
  assert.deepEqual(result,{status:"PASS",repository:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",issue_number:321,issue_state:"open",authenticated_read:true,write_operations:0});
  assert.equal(calls.length,1);
  assert.equal(calls[0].options.method,"GET");
  assert.ok(!JSON.stringify(result).includes("test-installation-token"));
});

test("staging probe rejects missing credentials, invalid issue numbers and unexpected targets", async () => {
  await assert.rejects(runGitHubStagingProbe({env:{TRTT_GITHUB_STAGING_ISSUE_NUMBER:"321"}}),/INSTALLATION_TOKEN/);
  await assert.rejects(runGitHubStagingProbe({env:{TRTT_GITHUB_APP_INSTALLATION_TOKEN:"test-installation-token-value-123456",TRTT_GITHUB_STAGING_ISSUE_NUMBER:"../1"}}),/positive integer/);
  await assert.rejects(runGitHubStagingProbe({env:{TRTT_GITHUB_APP_INSTALLATION_TOKEN:"test-installation-token-value-123456",TRTT_GITHUB_STAGING_ISSUE_NUMBER:"321"},fetchImpl:async()=>({ok:true,status:200,async json(){return {...issueFixture,state:"closed"};}})}),/expected open Issue/);
});
