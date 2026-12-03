import {mkdir,writeFile} from "node:fs/promises";
import {dirname,resolve} from "node:path";
const API="https://api.github.com";
const OWNER=process.env.DRDK_GITHUB_OWNER||"TRTT-VOYAGE";
const TOKEN=process.env.DRDK_REPOSITORY_READ_TOKEN||process.env.DRDK_GITHUB_TOKEN||process.env.GITHUB_TOKEN||"";
const OUTPUT=resolve(process.env.DRDK_INVENTORY_OUTPUT||"artifacts/repository-network-inventory.json");
async function getJson(url,fetchImpl,token){
 const headers={Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"};
 if(token)headers.Authorization="Bearer "+token;
 const response=await fetchImpl(url,{headers});
 if(!response.ok){const detail=await response.text().catch(()=>"");throw new Error("GitHub API "+response.status+" for "+url+": "+detail.slice(0,300));}
 return response.json();
}
export async function collectRepositoryInventory({owner=OWNER,token=TOKEN,fetchImpl=fetch}={}){
 if(typeof owner!=="string"||!/^[A-Za-z0-9-]+$/.test(owner))throw new Error("owner must be a GitHub account or organization slug");
 const records=[];
 for(let page=1;page<=100;page++){
  const url=API+"/users/"+encodeURIComponent(owner)+"/repos?type=owner&sort=updated&per_page=100&page="+page;
  const batch=await getJson(url,fetchImpl,token);
  if(!Array.isArray(batch))throw new Error("GitHub repository listing response was not an array");
  for(const r of batch){
   if(!r||typeof r.full_name!=="string")continue;
   records.push({full_name:r.full_name,owner:r.owner?.login||owner,visibility:r.private===true?"private":r.private===false?"public":"unknown",classification:r.fork===true?"fork_bridge":r.fork===false?"owner_original":"unknown",fork:typeof r.fork==="boolean"?r.fork:null,parent:r.parent?.full_name||null,source:r.source?.full_name||null,default_branch:r.default_branch||null,archived:r.archived===true,language:r.language||null,license_spdx:r.license?.spdx_id||null,topics:Array.isArray(r.topics)?r.topics:[],pushed_at:r.pushed_at||null,html_url:r.html_url||""});
  }
  if(batch.length<100)break;
  if(page===100)throw new Error("Repository listing exceeded the 10,000-item safety limit");
 }
 records.sort((a,b)=>a.full_name.localeCompare(b.full_name));
 const count=(fn)=>records.filter(fn).length;
 return {schema_version:"1.0",generated_at:new Date().toISOString(),owner,source_endpoint:"GET /users/{owner}/repos?type=owner",visibility_scope:token?"repositories visible to the configured token":"public repositories visible without authentication",completeness:"complete_for_api_response_only; token access may exclude private repositories",counts:{total:records.length,owner_original:count(x=>x.classification==="owner_original"),fork_bridge:count(x=>x.classification==="fork_bridge"),unknown_classification:count(x=>x.classification==="unknown"),private:count(x=>x.visibility==="private"),public:count(x=>x.visibility==="public"),archived:count(x=>x.archived),missing_license_metadata:count(x=>!x.license_spdx)},review_status:{fork_provenance:"metadata captured; individual review pending",license_compatibility:"SPDX metadata captured; legal review pending",security_posture:"NOT_ASSESSED",dependency_inventory:"NOT_SCANNED",capability_compatibility:"NOT_ASSESSED"},repositories:records};
}
async function main(){
 const report=await collectRepositoryInventory();
 await mkdir(dirname(OUTPUT),{recursive:true});
 await writeFile(OUTPUT,JSON.stringify(report,null,2)+"\n");
 if(process.env.GITHUB_STEP_SUMMARY){const c=report.counts;const lines=["## DR-DK Repository Network Inventory","", "- Visible repositories: "+c.total,"- Owner originals: "+c.owner_original,"- Fork/bridge repositories: "+c.fork_bridge,"- Unknown classification: "+c.unknown_classification,"- Private visible: "+c.private,"- Public visible: "+c.public,"- Security/dependency review: pending","- Coverage: "+report.visibility_scope,""].join("\n");await writeFile(process.env.GITHUB_STEP_SUMMARY,lines,{flag:"a"});}
 process.stdout.write(JSON.stringify({counts:report.counts,visibility_scope:report.visibility_scope,output:OUTPUT},null,2)+"\n");
}
if(process.argv[1]&&import.meta.url.endsWith(process.argv[1]))main().catch(e=>{process.stderr.write("Repository inventory failed: "+e.message+"\n");process.exitCode=1;});
