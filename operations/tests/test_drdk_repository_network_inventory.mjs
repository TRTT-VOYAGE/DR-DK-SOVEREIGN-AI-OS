import test from "node:test";
import assert from "node:assert/strict";
import {collectRepositoryInventory} from "../scripts/drdk_repository_network_inventory.mjs";
function response(data,status=200){return {ok:status>=200&&status<300,status,json:async()=>data,text:async()=>"mock error"};}
test("paginates and classifies owner originals and forks with provenance and license metadata",async()=>{
 const calls=[];
 const first=[{full_name:"TRTT-VOYAGE/alpha",owner:{login:"TRTT-VOYAGE"},private:false,fork:false,default_branch:"main",license:{spdx_id:"MIT"},topics:["agent"],language:"JavaScript"}];
 for(let i=0;i<99;i++)first.push({full_name:"TRTT-VOYAGE/original-"+i,owner:{login:"TRTT-VOYAGE"},private:false,fork:false,default_branch:"main"});
 const fetchImpl=async url=>{calls.push(url);const page=Number(new URL(url).searchParams.get("page"));if(page===1)return response(first);return response([{full_name:"TRTT-VOYAGE/beta",owner:{login:"TRTT-VOYAGE"},private:true,fork:true,parent:{full_name:"upstream/beta"},source:{full_name:"upstream/beta"},default_branch:"main"}]);};
 const report=await collectRepositoryInventory({owner:"TRTT-VOYAGE",token:"test-token",fetchImpl});
 assert.equal(report.counts.total,101);assert.equal(report.counts.owner_original,100);assert.equal(report.counts.fork_bridge,1);
 assert.equal(report.repositories.find(x=>x.full_name.endsWith("/beta")).parent,"upstream/beta");
 assert.equal(report.repositories.find(x=>x.full_name.endsWith("/alpha")).license_spdx,"MIT");
 assert.equal(report.review_status.security_posture,"NOT_ASSESSED");assert.equal(calls.length,2);
 assert.match(report.visibility_scope,/configured token/);
});
test("empty inventory returns zero counts and no invented records",async()=>{
 const report=await collectRepositoryInventory({owner:"TRTT-VOYAGE",token:"",fetchImpl:async()=>response([])});
 assert.equal(report.counts.total,0);assert.deepEqual(report.repositories,[]);assert.match(report.visibility_scope,/public repositories/);
});
test("invalid owner is rejected before API request",async()=>{
 await assert.rejects(()=>collectRepositoryInventory({owner:"bad owner",fetchImpl:async()=>{throw new Error("must not call");}}),/owner must be/);
});
test("API errors are surfaced rather than presenting a partial inventory as complete",async()=>{
 await assert.rejects(()=>collectRepositoryInventory({owner:"TRTT-VOYAGE",fetchImpl:async()=>response({},403)}),/GitHub API 403/);
});
