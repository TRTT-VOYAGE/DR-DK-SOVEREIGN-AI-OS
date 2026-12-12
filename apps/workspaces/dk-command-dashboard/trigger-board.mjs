export const REPOSITORY="TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS";
export const REGISTRY_URL="https://api.github.com/repos/"+REPOSITORY+"/contents/config/dk-100-trigger-registry.json?ref=main";
export const EXECUTION_URL="https://github.com/"+REPOSITORY+"/actions/workflows/dk-os-ai-execution-worker.yml";
export const ROUTER_URL="https://github.com/"+REPOSITORY+"/actions/workflows/dk-os-ai-execution-worker.yml";
export const DISPATCHABLE_IDS=new Set([1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,38,39,43,49]);
export const INTAKE_URL="https://github.com/"+REPOSITORY+"/actions/workflows/trtt-sovereign-trigger.yml";

export function buildTriggerBoardModel(registry){
  if(!registry||!Array.isArray(registry.triggers)||registry.total_triggers!==50) throw new Error("Canonical trigger registry is missing or invalid.");
  const triggers=registry.triggers.map(item=>{
    const implemented=item.status==="implemented";
    const dispatchable=DISPATCHABLE_IDS.has(item.id);
    const canDispatch=implemented&&dispatchable;
    return {id:item.id,key:item.key,title:item.title,status:item.status,implemented,dispatchable,mode:item.execution_mode,
      actionUrl:canDispatch?EXECUTION_URL:ROUTER_URL,
      actionLabel:canDispatch?"Open execution workflow":"Open read-only route"};
  }).sort((a,b)=>a.id-b.id);
  if(triggers.length!==50||new Set(triggers.map(t=>t.id)).size!==50) throw new Error("Registry must contain exactly 50 unique trigger IDs.");
  return {triggers,implemented:triggers.filter(t=>t.implemented).length,planned:triggers.filter(t=>!t.implemented).length};
}

async function loadRegistry(fetchImpl=fetch){
  const response=await fetchImpl(REGISTRY_URL,{headers:{accept:"application/vnd.github+json"}});
  if(!response.ok) throw new Error("GitHub registry request failed: HTTP "+response.status);
  const payload=await response.json();
  const bytes=Uint8Array.from(atob(payload.content.replace(/\s/g,"")),c=>c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}
function node(tag,className,text){const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=String(text);return el;}
function render(model){
  const root=document.getElementById("triggers");root.replaceChildren();
  document.getElementById("total").textContent=String(model.triggers.length);
  document.getElementById("active").textContent=String(model.implemented);
  document.getElementById("planned").textContent=String(model.planned);
  for(const item of model.triggers){
    const card=node("article","trigger");card.dataset.status=item.implemented?"active":"planned";card.dataset.search=(item.id+" "+item.key+" "+item.title).toLowerCase();
    card.append(node("span","pill "+(item.implemented?"active":"planned"),item.implemented?"IMPLEMENTED":"PLANNED"));
    card.append(node("h3", "", "DK-"+String(item.id).padStart(3,"0")+" · "+item.title));
    card.append(node("p","",item.key+" · "+item.mode));
    const link=node("a","action",item.actionLabel);link.href=item.actionUrl;link.target="_blank";link.rel="noopener noreferrer";card.append(link);
    root.append(card);
  }
  applyFilters();
}
function applyFilters(){
  const q=document.getElementById("search").value.trim().toLowerCase(),filter=document.getElementById("filter").value;
  let visible=0;
  for(const card of document.querySelectorAll(".trigger")){
    const matchText=card.dataset.search.includes(q),matchStatus=filter==="all"||card.dataset.status===filter;
    card.hidden=!(matchText&&matchStatus);if(!card.hidden)visible++;
  }
  const status=document.getElementById("load-state");
  if(status.dataset.loaded==="yes") status.textContent=visible+" matching triggers shown. Click opens the GitHub workflow form; dispatch remains a separate GitHub confirmation.";
}
if(typeof document!=="undefined"){
  document.getElementById("search").addEventListener("input",applyFilters);
  document.getElementById("filter").addEventListener("change",applyFilters);
  loadRegistry().then(registry=>{const model=buildTriggerBoardModel(registry);render(model);const status=document.getElementById("load-state");status.dataset.loaded="yes";status.textContent="Canonical main registry loaded · "+model.implemented+"/50 registered implemented · "+model.planned+" fail-closed.";})
    .catch(error=>{document.getElementById("load-state").textContent="Registry unavailable: "+String(error.message||error)+" · No trigger status assumed.";document.getElementById("triggers").replaceChildren(node("p","muted","Unable to load canonical registry. Refresh later; do not treat cached status as current."));});
}
