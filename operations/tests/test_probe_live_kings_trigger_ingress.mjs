import test from "node:test";
import assert from "node:assert/strict";
import {runLiveIngressProbe} from "../scripts/probe_live_kings_trigger_ingress.mjs";

const response=(status,body)=>({status,json:async()=>body});

test("live probe passes only when real health and readiness responses are ready",async()=>{
 const calls=[];
 const result=await runLiveIngressProbe({clock:()=>"2026-12-07T00:00:00.000Z",fetchImpl:async(url,options)=>{calls.push({url,options});return url.endsWith("/healthz")?response(200,{status:"alive",readiness:"not_checked"}):response(200,{status:"alive",readiness:"ready",components:{d1:"ready",runtime:"ready",executor:"ready"}});}});
 assert.equal(result.status,"PASS");assert.equal(result.production_ready,true);assert.equal(result.model_runtime_invoked,false);
 assert.equal(calls.length,2);assert.equal(calls[0].options.method,"GET");assert.equal(calls[1].url.endsWith("/readyz"),true);
});

test("readiness failure never reports production ready",async()=>{
 const result=await runLiveIngressProbe({fetchImpl:async url=>url.endsWith("/healthz")?response(200,{status:"alive"}):response(503,{status:"alive",readiness:"not_ready"})});
 assert.equal(result.status,"FAIL");assert.equal(result.production_service_reachable,true);assert.equal(result.production_ready,false);
});

test("network failure is a failed live probe, not a synthetic pass",async()=>{
 const result=await runLiveIngressProbe({fetchImpl:async()=>{throw new TypeError("network down");}});
 assert.equal(result.status,"FAIL");assert.equal(result.production_service_reachable,false);assert.equal(result.checks.healthz.error_code,"network_error");
});

test("probe rejects insecure or credential-bearing URLs",async()=>{
 await assert.rejects(runLiveIngressProbe({ingressUrl:"http://example.com"}),/HTTPS origin/);
 await assert.rejects(runLiveIngressProbe({ingressUrl:"https://name:password@example.com"}),/HTTPS origin/);
});

test("probe stops after health failure and never queues a task",async()=>{
 let calls=0;
 const result=await runLiveIngressProbe({fetchImpl:async()=>{calls++;return response(404,{error:"not found"});}});
 assert.equal(calls,1);assert.equal(result.production_ready,false);assert.ok(result.limitations.some(x=>x.includes("no task is queued")));
});


test("HTTP 404 on /readyz identifies a route/deployment mismatch, not a binding-readiness failure",async()=>{
 const result=await runLiveIngressProbe({fetchImpl:async url=>url.endsWith("/healthz")?response(200,{status:"alive",readiness:"not_checked"}):response(404,{error:"not found"})});
 assert.equal(result.status,"FAIL");
 assert.equal(result.production_service_reachable,true);
 assert.equal(result.production_ready,false);
 assert.equal(result.diagnostic.code,"readyz_route_not_found");
 assert.ok(result.diagnostic.likely_causes.some(x=>x.includes("predates the /readyz route")));
 assert.ok(result.diagnostic.excluded_by_current_source_contract.some(x=>x.includes("HTTP 503")));
});
