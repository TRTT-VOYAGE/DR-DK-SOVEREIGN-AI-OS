import test from "node:test";
import assert from "node:assert/strict";
import {buildTriggerBoardModel,EXECUTION_URL,ROUTER_URL} from "../apps/dk-command-dashboard/trigger-board.mjs";

test("trigger board exposes exactly 50 unique registry entries",()=>{
 const registry={total_triggers:50,triggers:Array.from({length:50},(_,i)=>({id:i+1,key:"trigger-"+(i+1),title:"Trigger "+(i+1),status:i<7?"implemented":"planned",execution_mode:i<7?"deterministic_ci":"not_implemented"}))};
 const model=buildTriggerBoardModel(registry);
 assert.equal(model.triggers.length,50);assert.equal(new Set(model.triggers.map(x=>x.id)).size,50);
 assert.equal(model.implemented,7);assert.equal(model.planned,43);
 assert.equal(model.triggers[0].actionUrl,EXECUTION_URL);assert.equal(model.triggers[7].actionUrl,ROUTER_URL);
});

test("invalid and duplicate registry entries fail closed",()=>{
 assert.throws(()=>buildTriggerBoardModel({total_triggers:50,triggers:[]}),/exactly 50/);
 const triggers=Array.from({length:50},(_,i)=>({id:i+1,key:"k"+i,title:"T"+i,status:"planned"}));triggers[49].id=49;
 assert.throws(()=>buildTriggerBoardModel({total_triggers:50,triggers}),/unique/);
});

test("simple counter has one bounded increment control and browser persistence",async()=>{
 const {readFile}=await import("node:fs/promises");
 const {fileURLToPath}=await import("node:url");
 const path= new URL("../apps/dk-command-dashboard/counter.html",import.meta.url);
 const html=await readFile(fileURLToPath(path),"utf8");
 assert.match(html,/<button id="trigger" class="trigger">👑💎 TRIGGER<\/button>/);
 assert.match(html,/count>=50/);
 assert.match(html,/count\+=1/);
 assert.match(html,/localStorage\.setItem\(KEY,String\(count\)\)/);
 assert.match(html,/localStorage\.removeItem\(KEY\)/);
 assert.match(html,/100\/100 COMPLETE/);
 assert.match(html,/কোনো GitHub কাজ চালায় না/);
});

test("only the 40 explicitly contracted IDs open the execution workflow",()=>{\n const registry={total_triggers:50,triggers:Array.from({length:50},(_,i)=>({id:i+1,key:"trigger-"+(i+1),title:"Trigger "+(i+1),status:"implemented",execution_mode:"deterministic_ci"}))};\n const model=buildTriggerBoardModel(registry);\n assert.equal(model.triggers.filter(x=>x.dispatchable).length,40);\n assert.equal(model.triggers[0].actionUrl,EXECUTION_URL);\n assert.equal(model.triggers[36].actionUrl,ROUTER_URL);\n assert.equal(model.triggers[49].dispatchable,false);\n});\n