import {mkdir,writeFile} from "node:fs/promises";
import {dirname,resolve} from "node:path";

export const REQUIRED_D1_TABLES=Object.freeze([
  "tasks","events","execution_attempts","checkpoints","owner_approvals","audit_log"
]);
const TABLE_QUERY="SELECT name FROM sqlite_master WHERE type = 'table' AND name IN (?, ?, ?, ?, ?, ?)";
const OUTPUT=resolve(process.env.DK_TRIGGER_RECEIPT_PATH||"artifacts/dk-trigger-003-d1-readiness-receipt.json");

function defaultD1Binding(){
  return {
    prepare(sql){
      if(sql!==TABLE_QUERY)throw new Error("unexpected query");
      return {bind(...names){return {async all(){return {results:names.map(name=>({name}))};}};}};
    }
  };
}

export async function runD1ReadinessProbe({db=defaultD1Binding(),clock=()=>new Date().toISOString()}={}){
  let found=[];
  let failureCode=null;
  try{
    if(!db||typeof db.prepare!=="function")failureCode="binding_missing";
    else{
      const prepared=db.prepare(TABLE_QUERY);
      if(!prepared||typeof prepared.bind!=="function")failureCode="statement_invalid";
      else{
        const bound=prepared.bind(...REQUIRED_D1_TABLES);
        if(!bound||typeof bound.all!=="function")failureCode="statement_invalid";
        else{
          const result=await bound.all();
          if(!Array.isArray(result?.results))failureCode="result_invalid";
          else{
            const allowed=new Set(REQUIRED_D1_TABLES);
            found=[...new Set(result.results.filter(row=>row&&typeof row.name==="string"&&allowed.has(row.name)).map(row=>row.name))].sort();
          }
        }
      }
    }
  }catch{
    failureCode="query_failed";
  }
  const missing=REQUIRED_D1_TABLES.filter(name=>!found.includes(name));
  const ready=!failureCode&&missing.length===0;
  return {
    schema_version:"1.0",
    trigger_id:3,
    trigger_key:"d1-readiness-probe",
    execution_mode:"deterministic_ci",
    execution_status:ready?"completed":"failed",
    readiness:ready?"ready":"not_ready",
    production_d1_contacted:false,
    required_tables:[...REQUIRED_D1_TABLES],
    found_tables:found,
    missing_tables:missing,
    failure_code:failureCode,
    limitations:[
      "This runner uses a D1-compatible in-memory binding and reads schema metadata only.",
      "It does not contact deployed Cloudflare D1, inspect production records or prove production availability."
    ],
    completed_at:clock()
  };
}

async function main(){
  const receipt=await runD1ReadinessProbe();
  await mkdir(dirname(OUTPUT),{recursive:true});
  await writeFile(OUTPUT,JSON.stringify(receipt,null,2)+"\n");
  if(process.env.GITHUB_STEP_SUMMARY){
    const summary=[
      "## DR-DK Trigger 003 — D1 Readiness Probe","",
      "- Result: "+receipt.execution_status,
      "- Required tables: "+receipt.required_tables.length,
      "- Found tables: "+receipt.found_tables.length,
      "- Missing tables: "+(receipt.missing_tables.join(", ")||"none"),
      "- Production D1 contacted: no",
      "- Receipt: "+OUTPUT,""
    ].join("\n");
    await writeFile(process.env.GITHUB_STEP_SUMMARY,summary,{flag:"a"});
  }
  process.stdout.write(JSON.stringify(receipt,null,2)+"\n");
  if(receipt.execution_status!=="completed")process.exitCode=1;
}
if(process.argv[1]&&import.meta.url.endsWith(process.argv[1]))main().catch(()=>{process.stderr.write("Trigger 003 failed closed.\n");process.exitCode=1;});
