const products = [
  {name:"SOVEREIGN AI OS",bn:"সার্বভৌম AI OS",desc:"Governance and orchestration",url:"https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",status:"Connected",symbol:"👑"},
  {name:"Command Center",bn:"কন্ট্রোল রুম",desc:"Operational control room",url:"https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-",status:"Connected",symbol:"🎛️"},
  {name:"Learning Journey",bn:"শেখার যাত্রা",desc:"Learning and documentation",url:"https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-",status:"Connected",symbol:"📚"},
  {name:"IDEAS GODOWN",bn:"আইডিয়ার গোডাউন",desc:"Private idea and provenance workspace",url:"",status:"Private / not linked",symbol:"📦"},
  {name:"Private Vault",bn:"প্রাইভেট ভল্ট",desc:"Reserved for encrypted private storage",url:"",status:"Not linked",symbol:"🔐"},
  {name:"Video Studio",bn:"ভিডিও স্টুডিও",desc:"Creator workspace",url:"",status:"Planned",symbol:"🎬"},
  {name:"NEWS BLOG",bn:"নিউজ ব্লগ",desc:"Editorial publishing workspace",url:"",status:"Planned",symbol:"📰"},
  {name:"DK SHOP",bn:"ডি কে শপ",desc:"Marketplace",url:"",status:"Planned",symbol:"🛍️"},
  {name:"VOYAGE",bn:"ভয়েজ",desc:"Travel discovery and guides",url:"https://trttvoyage.com",status:"Website",symbol:"🚢"}
];
const grid=document.querySelector("#productGrid"), search=document.querySelector("#catalogSearch"), count=document.querySelector("#resultCount"), empty=document.querySelector("#emptyState");
let language="en";
const translations={en:{home:"Home",blog:"Blog",news:"News",video:"Video",godown:"Godown",vault:"Vault",chat:"AI Chat",products:"Nine product areas",tagline:"What are you looking for? One fork is a starting point for the nine-SaaS roadmap."},bn:{home:"হোম",blog:"ব্লগ",news:"সংবাদ",video:"ভিডিও",godown:"গোডাউন",vault:"ভল্ট",chat:"AI চ্যাট",products:"নয়টি পণ্য বিভাগ",tagline:"কি খুঁজতেছো? একটি Fork হলো নয়টি SaaS রোডম্যাপের শুরু।"}};
function render(){
 const q=search.value.trim().toLocaleLowerCase();
 const found=products.filter(p=>[p.name,p.bn,p.desc,p.status].join(" ").toLocaleLowerCase().includes(q));
 grid.replaceChildren();
 found.forEach(p=>{
  const card=document.createElement("article");card.className="product-card";
  const icon=document.createElement("div");icon.className="card-icon";icon.textContent=p.symbol;
  const title=document.createElement("h3");title.textContent=language==="bn"?p.bn:p.name;
  const desc=document.createElement("p");desc.textContent=p.desc;
  const status=document.createElement("span");status.className="status";status.textContent=p.status;
  card.append(icon,title,desc,status);
  if(p.url){const a=document.createElement("a");a.href=p.url;a.textContent="Open destination ↗";a.target="_blank";a.rel="noopener noreferrer";card.append(a);}
  else {const note=document.createElement("span");note.className="muted";note.textContent="Destination not configured";card.append(note);}
  grid.append(card);
 });
 count.textContent=found.length+" / 9";
 empty.hidden=found.length!==0;
}
search.addEventListener("input",render);
document.querySelector("#searchForm").addEventListener("submit",e=>{e.preventDefault();render();});
document.querySelector("#languageToggle").addEventListener("click",()=>{
 language=language==="en"?"bn":"en";
 document.documentElement.lang=language;
 document.querySelectorAll("[data-i18n]").forEach(el=>{const key=el.dataset.i18n;if(translations[language][key])el.textContent=translations[language][key];});
 document.querySelector("#languageToggle").textContent=language==="en"?"বাংলা":"English";render();
});
const toggle=document.querySelector("#menuToggle"),nav=document.querySelector("#primaryNav");
toggle.addEventListener("click",()=>{const open=toggle.getAttribute("aria-expanded")!=="true";toggle.setAttribute("aria-expanded",String(open));nav.classList.toggle("open",open);});
nav.addEventListener("click",e=>{if(e.target.closest("a")){nav.classList.remove("open");toggle.setAttribute("aria-expanded","false");}});
render();
