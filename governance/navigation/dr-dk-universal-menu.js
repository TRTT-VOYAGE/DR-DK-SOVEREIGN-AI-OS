/* DR-DK Universal Mega Menu v1 — source in DR-DK SOVEREIGN AI OS.
 * Fetches the canonical JSON catalogue; safe local fallback; no third-party assets.
 * Install via a reviewed site adapter. Merging this file does not deploy it.
 */
(() => {
  "use strict";
  if (typeof document === "undefined" || !document.body || document.getElementById("trtt-universal-menu")) return;
  const CATALOG_URL = "https://raw.githubusercontent.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS/main/navigation/menu-catalog.json";
  const fallback = {"schema_version":"1.0","menu_id":"trtt-universal-mega-menu","brand":"👑💎 TRTT VOYAGE","updated_at":"2026-12-05","description":"Canonical navigation catalogue for TRTT Voyage web properties. Original design and verified destinations only.","groups":[{"id":"explore","label":"Explore TRTT","items":[{"label":"TRTT Voyage","url":"https://trttvoyage.com","description":"Official website"}]},{"id":"travel","label":"Travel & Guides","items":[{"label":"TRTT Voyage travel resources","url":"https://trttvoyage.com","description":"Travel content and guides"}]},{"id":"tools","label":"Tools & SaaS","items":[{"label":"Free Tools & SaaS","url":"https://github.com/TRTT-VOYAGE/DR-DK-SAAS-NEW","description":"Tools and product portfolio"}]},{"id":"news","label":"News & Media","items":[{"label":"TRTT Voyage publishing source","url":"https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-ALL-LIVE","description":"Website and content source"}]},{"id":"os","label":"DR-DK OS & Projects","items":[{"label":"DR-DK SOVEREIGN AI OS","url":"https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS","description":"Governance and orchestration"},{"label":"Diamond King Command Center","url":"https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-","description":"Owner control desk"},{"label":"Learning Journey","url":"https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-","description":"Learning and evidence journal"},{"label":"Founder profile","url":"https://github.com/TRTT-VOYAGE/ABU-TAHER","description":"Public portfolio and profile"}]},{"id":"community","label":"Community","items":[{"label":"TRTT Voyage on GitHub","url":"https://github.com/TRTT-VOYAGE","description":"GitHub organization"},{"label":"WhatsApp Channel","url":"https://whatsapp.com/channel/0029Vb8co9VDeONEz0B5e51M","description":"Community updates"},{"label":"Telegram Channel","url":"https://t.me/trttnews24bd","description":"Community updates"},{"label":"Facebook Page","url":"https://www.facebook.com/profile.php?id=61595319351601","description":"Social updates"},{"label":"CodePen profile","url":"https://codepen.io/Abu-Taher-the-styleful","description":"Public code experiments"},{"label":"Buy Me a Coffee","url":"https://buymeacoffee.com/engrtaher20","description":"Creator support"}]}]};
  const validCatalog = (data) => data && data.schema_version === "1.0" && Array.isArray(data.groups) &&
    data.groups.every(group => typeof group.label === "string" && Array.isArray(group.items) &&
      group.items.every(item => typeof item.label === "string" && typeof item.url === "string" && /^https:\/\//i.test(item.url)));
  const loadCatalog = async () => {
    try {
      const response = await fetch(CATALOG_URL, { credentials: "omit", cache: "no-cache" });
      if (!response.ok) throw new Error("catalogue unavailable");
      const data = await response.json();
      return validCatalog(data) ? data : fallback;
    } catch (_) { return fallback; }
  };
  const render = (catalogue) => {
    if (!validCatalog(catalogue)) catalogue = fallback;
    const style = document.createElement("style");
    style.textContent = `
      #trtt-universal-menu{--trtt-gold:#d6a542;--trtt-pink:#e98baf;--trtt-bg:#11152d;position:relative;z-index:9999;background:var(--trtt-bg);color:#fff;border-bottom:1px solid #6c5224;font:14px/1.45 system-ui,sans-serif}
      #trtt-universal-menu *{box-sizing:border-box}
      #trtt-universal-menu .tum-wrap{max-width:1440px;margin:auto;padding:10px clamp(12px,3vw,24px)}
      #trtt-universal-menu .tum-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
      #trtt-universal-menu .tum-brand{color:#ffd700;font-weight:900;letter-spacing:.04em;white-space:nowrap}
      #trtt-universal-menu button,#trtt-universal-menu input{font:inherit}
      #trtt-universal-menu .tum-toggle{border:1px solid var(--trtt-gold);border-radius:8px;background:#1b2344;color:#fff;padding:8px 12px;cursor:pointer}
      #trtt-universal-menu .tum-search{flex:1;min-width:180px;max-width:380px;padding:9px 12px;border:1px solid #8a7952;border-radius:8px;background:#fff;color:#111}
      #trtt-universal-menu .tum-panel{display:none;padding:14px 0 4px}
      #trtt-universal-menu[data-open="true"] .tum-panel{display:block}
      #trtt-universal-menu .tum-groups{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
      #trtt-universal-menu .tum-group{min-width:0;border-top:2px solid var(--trtt-gold);padding-top:8px}
      #trtt-universal-menu h3{margin:0 0 8px;color:var(--trtt-pink);font-size:14px}
      #trtt-universal-menu .tum-link{display:block;padding:7px 8px;margin:3px 0;border-radius:6px;color:#f7e7b5;text-decoration:none}
      #trtt-universal-menu .tum-link:hover,#trtt-universal-menu .tum-link:focus-visible,#trtt-universal-menu button:focus-visible,#trtt-universal-menu input:focus-visible{outline:2px solid #67e8f9;outline-offset:2px;background:#ffffff12}
      #trtt-universal-menu .tum-desc{display:block;color:#c5c7d4;font-size:11px}
      #trtt-universal-menu .tum-empty{color:#c5c7d4;padding:8px}
      @media(max-width:720px){#trtt-universal-menu .tum-groups{grid-template-columns:repeat(2,minmax(0,1fr))}}
      @media(max-width:480px){#trtt-universal-menu .tum-groups{grid-template-columns:1fr}#trtt-universal-menu .tum-search{max-width:none;flex-basis:100%}}
      @media(prefers-reduced-motion:reduce){#trtt-universal-menu *{scroll-behavior:auto!important;transition:none!important}}
    `;
    document.head.appendChild(style);
    const nav = document.createElement("nav");
    nav.id = "trtt-universal-menu";
    nav.setAttribute("aria-label","TRTT Voyage universal navigation");
    nav.dataset.open = "false";
    const wrap = document.createElement("div"); wrap.className = "tum-wrap";
    const top = document.createElement("div"); top.className = "tum-top";
    const brand = document.createElement("span"); brand.className = "tum-brand"; brand.textContent = catalogue.brand || "👑💎 TRTT VOYAGE";
    const toggle = document.createElement("button"); toggle.type = "button"; toggle.className = "tum-toggle"; toggle.setAttribute("aria-expanded","false"); toggle.textContent = "Explore menu";
    const search = document.createElement("input"); search.className = "tum-search"; search.type = "search"; search.placeholder = "Search pages and tools"; search.setAttribute("aria-label","Search menu links");
    const panel = document.createElement("div"); panel.className = "tum-panel";
    const groups = document.createElement("div"); groups.className = "tum-groups";
    const entries = [];
    catalogue.groups.forEach(group => {
      const section = document.createElement("section"); section.className = "tum-group";
      const heading = document.createElement("h3"); heading.textContent = group.label; section.appendChild(heading);
      group.items.forEach(item => {
        const a = document.createElement("a"); a.className = "tum-link"; a.href = item.url; a.textContent = item.label; a.target = "_blank"; a.rel = "noopener noreferrer";
        const desc = document.createElement("span"); desc.className = "tum-desc"; desc.textContent = item.description || ""; a.appendChild(desc);
        section.appendChild(a); entries.push({a, group:section, text:(group.label+" "+item.label+" "+(item.description||"")).toLowerCase()});
      });
      groups.appendChild(section);
    });
    const empty = document.createElement("p"); empty.className = "tum-empty"; empty.textContent = "No matching links."; empty.hidden = true;
    const note = document.createElement("p"); note.className = "tum-desc"; note.textContent = "One shared TRTT navigation catalogue. Destination availability depends on each host.";
    panel.append(groups,empty,note); top.append(brand,toggle,search); wrap.append(top,panel); nav.appendChild(wrap); document.body.prepend(nav);
    toggle.addEventListener("click",() => { const open = nav.dataset.open !== "true"; nav.dataset.open = String(open); toggle.setAttribute("aria-expanded",String(open)); toggle.textContent = open ? "Close menu" : "Explore menu"; });
    search.addEventListener("input",() => {
      const q = search.value.trim().toLowerCase(); let shown = 0;
      const sectionCounts = new Map();
      entries.forEach(entry => { const visible = !q || entry.text.includes(q); entry.a.hidden = !visible; if (visible) { shown++; sectionCounts.set(entry.group,(sectionCounts.get(entry.group)||0)+1); } });
      groups.querySelectorAll(".tum-group").forEach(section => { section.hidden = q.length>0 && !sectionCounts.has(section); });
      empty.hidden = shown !== 0;
      if (q) { nav.dataset.open = "true"; toggle.setAttribute("aria-expanded","true"); toggle.textContent = "Close menu"; }
    });
  };
  loadCatalog().then(render);
})();
