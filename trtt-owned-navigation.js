(() => {
  "use strict";
  if (typeof document === "undefined" || !document.body || document.getElementById("trtt-owned-network")) return;
  const links = [
    ["TRTT Voyage website","https://www.trttvoyage.com"],
    ["DR-DK SOVEREIGN AI OS","https://github.com/TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS"],
    ["Diamond King Command Center","https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-DIAMOND--KING--COMMAND-CENTER-CHAT-GPT6-"],
    ["TRTT Voyage source repository","https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-ALL-LIVE"],
    ["Abu Taher profile","https://github.com/TRTT-VOYAGE/ABU-TAHER"],
    ["Learning Journey","https://github.com/TRTT-VOYAGE/TRTT-VOYAGE-LERLING-JOURNEY-FROM-DIAMOND-KING-"],
    ["Free Tools & SaaS","https://github.com/TRTT-VOYAGE/DR-DK-SAAS-NEW"],
    ["TRTT Voyage on GitHub","https://github.com/TRTT-VOYAGE"],
    ["WhatsApp Channel","https://whatsapp.com/channel/0029Vb8co9VDeONEz0B5e51M"],
    ["Telegram Channel","https://t.me/trttnews24bd"],
    ["Facebook Page","https://www.facebook.com/profile.php?id=61595319351601"],
    ["CodePen profile","https://codepen.io/Abu-Taher-the-styleful"],
    ["Buy Me a Coffee","https://buymeacoffee.com/engrtaher20"],
    ["Vercel project URL · availability unverified","https://cocvghuj-trtt-news-bot.vercel.app/"]
  ];
  const style = document.createElement("style");
  style.id = "trtt-owned-network-style";
  style.textContent = "#trtt-owned-network{position:relative;z-index:20;width:100%;padding:9px clamp(12px,3vw,24px);background:#101010;color:#f7f3e8;border-bottom:1px solid #6c5224;font:14px/1.45 system-ui,-apple-system,Segoe UI,sans-serif}#trtt-owned-network *{box-sizing:border-box}#trtt-owned-network .trtt-network-inner{max-width:1440px;margin:0 auto;display:flex;align-items:center;gap:14px;flex-wrap:wrap}#trtt-owned-network .trtt-network-brand{color:#ffd700;font-weight:900;letter-spacing:.04em;white-space:nowrap}#trtt-owned-network details{min-width:0;flex:1}#trtt-owned-network summary{cursor:pointer;color:#e98baf;font-weight:800;min-height:36px;display:flex;align-items:center;list-style-position:inside}#trtt-owned-network .trtt-network-links{display:flex;flex-wrap:wrap;gap:7px;padding:9px 0 3px}#trtt-owned-network a{display:inline-flex;align-items:center;min-height:34px;padding:6px 10px;border:1px solid #514329;border-radius:999px;color:#f7e7b5;text-decoration:none;font-size:12px;white-space:nowrap}#trtt-owned-network a:hover,#trtt-owned-network a:focus-visible{border-color:#ffd700;background:#ffd70018;color:#fff;outline:2px solid #67e8f9;outline-offset:2px}#trtt-owned-network .trtt-network-note{width:100%;color:#b9b3a5;font-size:11px}@media(max-width:600px){#trtt-owned-network .trtt-network-inner{display:block}#trtt-owned-network .trtt-network-brand{display:block;margin-bottom:4px}#trtt-owned-network .trtt-network-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}#trtt-owned-network a{white-space:normal;justify-content:center;text-align:center;min-height:42px}}@media(prefers-reduced-motion:reduce){#trtt-owned-network *{scroll-behavior:auto!important;transition:none!important}}";
  document.head.appendChild(style);
  const nav = document.createElement("nav");
  nav.id = "trtt-owned-network";
  nav.setAttribute("aria-label","TRTT Voyage owned pages and social destinations");
  const inner = document.createElement("div");
  inner.className = "trtt-network-inner";
  const brand = document.createElement("span");
  brand.className = "trtt-network-brand";
  brand.textContent = "👑💎 TRTT NETWORK";
  const details = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent = "Open owned pages, tools and social links";
  const list = document.createElement("div");
  list.className = "trtt-network-links";
  links.forEach(([label,href]) => {
    const a = document.createElement("a");
    a.href = href; a.textContent = label; a.target = "_blank"; a.rel = "noopener noreferrer";
    if (label.includes("unverified")) a.title = "Listed in the TRTT Voyage repository README; public production alias not independently verified.";
    list.appendChild(a);
  });
  const note = document.createElement("div");
  note.className = "trtt-network-note";
  note.textContent = "Cloudflare public page URL is not listed yet. Vercel project URL is owner-documented but public availability is not independently verified. Private repositories are intentionally excluded.";
  details.append(summary,list,note); inner.append(brand,details); nav.appendChild(inner); document.body.prepend(nav);
})();