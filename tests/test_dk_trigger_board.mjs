import test from "node:test";
import assert from "node:assert/strict";
import {buildTriggerBoardModel,EXECUTION_URL,ROUTER_URL} from "../apps/dk-command-dashboard/trigger-board.mjs";

test("trigger board exposes exactly 100 unique registry entries",()=>{
 const registry={total_triggers:100,triggers:Array.from({length:100},(_,i)=>({id:i+1,key:"trigger-"+(i+1),title:"Trigger "+(i+1),status:i<7?"implemented":"planned",execution_mode:i<7?"deterministic_ci":"not_implemented"}))};
 const model=buildTriggerBoardModel(registry);
 assert.equal(model.triggers.length,100);assert.equal(new Set(model.triggers.map(x=>x.id)).size,100);
 assert.equal(model.implemented,7);assert.equal(model.planned,93);
 assert.equal(model.triggers[0].actionUrl,EXECUTION_URL);assert.equal(model.triggers[7].actionUrl,ROUTER_URL);
});

test("invalid and duplicate registry entries fail closed",()=>{
 assert.throws(()=>buildTriggerBoardModel({total_triggers:100,triggers:[]}),/exactly 100/);
 const triggers=Array.from({length:100},(_,i)=>({id:i+1,key:"k"+i,title:"T"+i,status:"planned"}));triggers[99].id=99;
 assert.throws(()=>buildTriggerBoardModel({total_triggers:100,triggers}),/unique/);
});
