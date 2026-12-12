import test from "node:test";
import assert from "node:assert/strict";
import {REQUIRED_D1_TABLES,runD1ReadinessProbe} from "../scripts/dk_d1_readiness_probe.mjs";

function dbWith(results){
  return {prepare(sql){
    assert.match(sql,/sqlite_master/);
    return {bind(...names){
      assert.deepEqual(names,REQUIRED_D1_TABLES);
      return {async all(){return {results};}};
    }};
  }};
}

test("Trigger 003 passes when all six canonical D1 tables exist",async()=>{
  const receipt=await runD1ReadinessProbe({db:dbWith(REQUIRED_D1_TABLES.map(name=>({name}))),clock:()=>"2026-12-03T00:00:00.000Z"});
  assert.equal(receipt.trigger_id,3);
  assert.equal(receipt.execution_status,"completed");
  assert.equal(receipt.readiness,"ready");
  assert.deepEqual(receipt.missing_tables,[]);
  assert.equal(receipt.production_d1_contacted,false);
});

test("Trigger 003 fails closed and names missing tables without reading rows",async()=>{
  const receipt=await runD1ReadinessProbe({db:dbWith([{name:"tasks"},{name:"events"}])});
  assert.equal(receipt.execution_status,"failed");
  assert.equal(receipt.readiness,"not_ready");
  assert.deepEqual(receipt.missing_tables,REQUIRED_D1_TABLES.filter(name=>!["tasks","events"].includes(name)));
  assert.deepEqual(receipt.found_tables,["events","tasks"]);
});

test("Trigger 003 fails closed when D1 binding is missing",async()=>{
  const receipt=await runD1ReadinessProbe({db:null});
  assert.equal(receipt.execution_status,"failed");
  assert.equal(receipt.failure_code,"binding_missing");
  assert.equal(receipt.production_d1_contacted,false);
});

test("Trigger 003 fails closed for malformed D1 result",async()=>{
  const receipt=await runD1ReadinessProbe({db:{prepare(){return {bind(){return {async all(){return {results:null};}};}};}}});
  assert.equal(receipt.execution_status,"failed");
  assert.equal(receipt.failure_code,"result_invalid");
});

test("Trigger 003 fails closed when the D1 metadata query throws",async()=>{
  const receipt=await runD1ReadinessProbe({db:{prepare(){throw new Error("private diagnostic");}}});
  assert.equal(receipt.execution_status,"failed");
  assert.equal(receipt.failure_code,"query_failed");
  assert.equal(JSON.stringify(receipt).includes("private diagnostic"),false);
});

test("Trigger 003 receipt exposes no credentials or production claim",async()=>{
  const receipt=await runD1ReadinessProbe();
  const serialized=JSON.stringify(receipt).toLowerCase();
  assert.equal(receipt.production_d1_contacted,false);
  assert.equal(serialized.includes("authorization"),false);
  assert.equal(serialized.includes("token"),false);
  assert.equal(serialized.includes("secret"),false);
});
