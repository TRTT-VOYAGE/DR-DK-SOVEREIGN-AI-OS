import test from "node:test";
import assert from "node:assert/strict";
import {createKingsEventDispatcher} from "../scripts/dispatch_kings_trigger_event.mjs";
const token="ghs_"+ "a".repeat(36);
function fixture(status=202,result={status:"accepted",execution_status:"completed"}){const calls=[];const dispatch=createKingsEventDispatcher({fetchImpl:async(url,options)=>{calls.push({url,options});return {status,json:async()=>result};}});return {dispatch,calls};}
const input={ingressUrl:"https://trtt-king-trigger-bridge.example.workers.dev",token,taskId:"TRTT-20261202-EXECUTOR",issueNumber:456};
test("dispatches exact durable task event to Cloudflare ingress using short-lived bearer token",async()=>{const f=fixture(),r=await f.dispatch(input);assert.equal(r.status,"accepted");assert.equal(f.calls[0].url,"https://trtt-king-trigger-bridge.example.workers.dev/v1/events");assert.equal(f.calls[0].options.headers.authorization,"Bearer "+token);assert.deepEqual(JSON.parse(f.calls[0].options.body),{event_type:"kings.trigger.task.requested",event_id:"kings-TRTT-20261202-EXECUTOR",task_id:input.taskId,repository:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",issue_number:456,action:"START"});});
test("treats a repeated stable event as an idempotent duplicate",async()=>{const f=fixture(200,{status:"duplicate_ignored"}),r=await f.dispatch(input);assert.equal(r.status,"duplicate_ignored");});
test("rejects non-Cloudflare, insecure and credential-bearing ingress URLs",async()=>{const f=fixture();for(const ingressUrl of ["http://trtt.workers.dev","https://evil.example","https://user:pass@trtt.workers.dev","https://trtt.workers.dev/path"])await assert.rejects(()=>f.dispatch({...input,ingressUrl}),/workers.dev/);});
test("rejects invalid token, task identity and issue number before network",async()=>{const f=fixture();await assert.rejects(()=>f.dispatch({...input,token:"bad"}),/token/);await assert.rejects(()=>f.dispatch({...input,taskId:"bad"}),/task ID/);await assert.rejects(()=>f.dispatch({...input,issueNumber:0}),/issue number/);assert.equal(f.calls.length,0);});
test("fails closed on non-accepted ingress response",async()=>{const f=fixture(503,{error:"not_ready"});await assert.rejects(()=>f.dispatch(input),/HTTP 503/);});

test("returns terminal completion after synchronous executor callback",async()=>{const f=fixture(200,{status:"completed"}),r=await f.dispatch(input);assert.equal(r.status,"completed");});
test("does not report failed executor result as successful dispatch",async()=>{const f=fixture(200,{status:"failed",error_code:"execution_failed"});await assert.rejects(()=>f.dispatch(input),/terminal failure/);});
