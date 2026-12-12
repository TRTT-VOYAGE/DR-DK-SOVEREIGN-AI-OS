import test from "node:test";
import assert from "node:assert/strict";
import {runPrivateRuntimeHealthProbe} from "../scripts/dk_private_runtime_health_probe.mjs";
test("Trigger 004 verifies healthy runtime readiness and degraded scenarios",async()=>{
 const receipt=await runPrivateRuntimeHealthProbe({clock:()=>"2026-12-03T00:00:00.000Z"});
 assert.equal(receipt.trigger_id,4);assert.equal(receipt.execution_status,"completed");assert.equal(receipt.readiness,"contract_verified");
 assert.equal(receipt.scenarios.length,5);assert.ok(receipt.scenarios.every(s=>s.passed));
 assert.equal(receipt.scenarios.find(s=>s.name==="healthy_runtime").observed.readiness,"ready");
 assert.equal(receipt.scenarios.find(s=>s.name==="missing_ingress_binding").observed.readiness,"not_ready");
 assert.equal(receipt.scenarios.find(s=>s.name==="missing_callback_secret").observed.readiness,"not_ready");
 assert.equal(receipt.scenarios.find(s=>s.name==="executor_unavailable").observed.executor_configured,false);
 assert.equal(receipt.scenarios.find(s=>s.name==="executor_binding_throws").observed.executor_configured,false);
});
test("Trigger 004 never contacts a production runtime",async()=>{const r=await runPrivateRuntimeHealthProbe();assert.equal(r.production_runtime_contacted,false);assert.ok(r.limitations.some(x=>x.includes("does not contact a deployed Cloudflare Worker")));});
test("Trigger 004 keeps liveness separate from readiness",async()=>{const r=await runPrivateRuntimeHealthProbe();for(const s of r.scenarios){assert.equal(s.observed.status,"alive");assert.equal(s.observed.readiness,s.expected_readiness);}});
test("Trigger 004 receipt contains no secret material or exception diagnostics",async()=>{const s=JSON.stringify(await runPrivateRuntimeHealthProbe()).toLowerCase();assert.equal(s.includes("private diagnostic"),false);assert.equal(s.includes("authorization"),false);assert.equal(s.includes("token"),false);assert.equal(s.includes("a".repeat(64)),false);assert.equal(s.includes("b".repeat(64)),false);assert.equal(s.includes("c".repeat(64)),false);});
