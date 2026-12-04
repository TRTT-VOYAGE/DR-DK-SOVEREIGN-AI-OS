(() => {
  "use strict";
  const translations = {
    en: {
      navHome:"Home",navBlog:"Blog",navNews:"News",navVideo:"Video",navGodown:"Godown",navVault:"Vault",navAI:"AI Chat",login:"Login · soon",
      eyebrow:"TRTT VOYAGE · SOVEREIGN WORKSPACE",heroTitle:"One OS. Nine destinations. One clear way in.",
      heroCopy:"Find tools, learning, travel, news and creator workspaces without digging through endless menus.",
      searchLabel:"Search products and content",searchPlaceholder:"What are you looking for? Search tools, SaaS, travel, news…",searchButton:"Search",
      promise:"Fork-to-scale is the mission: registered repositories can be coordinated through approved permissions, checks and audit trails. Not a one-click 1,000-repo feature yet.",
      discover:"DISCOVER THE ECOSYSTEM",productsTitle:"Nine focused destinations",
      productsIntro:"One shared design language. Each product keeps its own purpose, data boundary and access rules.",
      empty:"No matching destinations. Try another search.",daily:"THE DAILY DESK",contentTitle:"Travel, ideas and honest updates",
      contentIntro:"GitHub is the source of truth for project updates. Editorial drafts stay reviewable before publication.",
      travelNews:"Travel news",travelNewsCopy:"One useful travel update, sourced and checked.",
      freeTools:"Free tools",freeToolsCopy:"A practical tool idea or improvement, with working formulas.",
      travelDiary:"Travel diary",travelDiaryCopy:"A traveller’s diary with real context and useful details.",
      githubNews:"GitHub news",githubNewsCopy:"Verified updates from our repositories and build work.",
      kingJournal:"Diamond King journal",kingJournalCopy:"AI build notes, clearly labelled as assistant-generated.",
      rajaDiary:"Diamond Raja diary",rajaDiaryCopy:"Owner-authored diary entries, published only with approval.",
      accessTitle:"One ecosystem. Clear boundaries.",
      accessCopy:"Login, private Vault access, cross-app SSO and scheduled publishing require their own secure implementation. This hub does not collect passwords or claim those services are live.",
      footer:"Truth over hype · Built with evidence"
    },
    bn: {
      navHome:"হোম",navBlog:"ব্লগ",navNews:"সংবাদ",navVideo:"ভিডিও",navGodown:"গোডাউন",navVault:"ভল্ট",navAI:"এআই চ্যাট",login:"লগইন · শিগগিরই",
      eyebrow:"TRTT VOYAGE · SOVEREIGN WORKSPACE",heroTitle:"এক OS। নয়টি গন্তব্য। সহজ একটি প্রবেশপথ।",
      heroCopy:"অগণিত মেনু ঘাঁটাঘাঁটি ছাড়াই টুলস, শিক্ষা, ভ্রমণ, সংবাদ ও ক্রিয়েটর ওয়ার্কস্পেস খুঁজে নিন।",
      searchLabel:"প্রোডাক্ট ও কনটেন্ট খুঁজুন",searchPlaceholder:"কি খুঁজতেছো? টুলস, SaaS, ভ্রমণ, সংবাদ…",searchButton:"খুঁজুন",
      promise:"Fork-to-scale আমাদের লক্ষ্য: অনুমোদিত permission, checks ও audit trail দিয়ে নিবন্ধিত repository সমন্বয় করা যাবে। ১ ক্লিকে ১,০০০ repo চালানোর ফিচার এখনো চালু নয়।",
      discover:"আমাদের ইকোসিস্টেম",productsTitle:"নয়টি নির্দিষ্ট গন্তব্য",
      productsIntro:"একই ডিজাইন, কিন্তু প্রতিটি পণ্যের আলাদা উদ্দেশ্য, ডেটা-সীমানা ও প্রবেশাধিকার থাকবে।",
      empty:"মিল পাওয়া যায়নি। অন্য শব্দ দিয়ে খুঁজুন।",daily:"প্রতিদিনের ডেস্ক",contentTitle:"ভ্রমণ, আইডিয়া ও সত্য আপডেট",
      contentIntro:"প্রজেক্ট আপডেটের মূল উৎস GitHub। প্রকাশের আগে সম্পাদকীয় খসড়া যাচাই করা হবে।",
      travelNews:"ভ্রমণ সংবাদ",travelNewsCopy:"সূত্র যাচাই করা একটি দরকারি ভ্রমণ আপডেট।",
      freeTools:"ফ্রি টুলস",freeToolsCopy:"কার্যকর ফর্মুলাসহ একটি ব্যবহারিক টুল বা উন্নয়ন।",
      travelDiary:"ভ্রমণ ডায়েরি",travelDiaryCopy:"বাস্তব প্রেক্ষাপট ও দরকারি তথ্যসহ ভ্রমণ ডায়েরি।",
      githubNews:"GitHub সংবাদ",githubNewsCopy:"আমাদের repository ও build-এর যাচাইকৃত আপডেট।",
      kingJournal:"ডায়মন্ড কিং জার্নাল",kingJournalCopy:"AI-এর তৈরি build note—স্পষ্টভাবে AI লেখা হিসেবে চিহ্নিত।",
      rajaDiary:"ডায়মন্ড রাজার ডায়েরি",rajaDiaryCopy:"মালিকের লেখা ডায়েরি—অনুমোদনের পরেই প্রকাশ।",
      accessTitle:"এক ইকোসিস্টেম। স্পষ্ট নিরাপত্তা-সীমানা।",
      accessCopy:"Login, Private Vault, cross-app SSO ও scheduled publishing-এর জন্য আলাদা নিরাপদ implementation দরকার। এই হাব password নেয় না এবং সেবাগুলো চালু বলে দাবি করে না।",
      footer:"হাইপ নয়, সত্য · প্রমাণসহ নির্মিত"
    }
  };
  let language = "en";
  let products = [];
  const grid = document.getElementById("product-grid");
  const search = document.getElementById("site-search");
  const empty = document.getElementById("empty-state");
  const nav = document.getElementById("primary-nav");
  const toggle = document.getElementById("menu-toggle");
  const langToggle = document.getElementById("language-toggle");
  const headerSearch = document.getElementById("header-search");

  function setLanguage(next) {
    language = next;
    document.documentElement.lang = next === "bn" ? "bn" : "en";
    document.querySelectorAll("[data-i18n]").forEach(node => {
      const key = node.dataset.i18n;
      if (translations[next][key]) node.textContent = translations[next][key];
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(node => {
      const key = node.dataset.i18nPlaceholder;
      if (translations[next][key]) node.placeholder = translations[next][key];
    });
    langToggle.textContent = next === "en" ? "বাংলা" : "English";
    renderProducts(search.value);
  }

  function renderProducts(query = "") {
    const term = query.trim().toLocaleLowerCase();
    const matches = products.filter(item => {
      const haystack = [item.name.en,item.name.bn,item.description.en,item.description.bn,item.category].join(" ").toLocaleLowerCase();
      return haystack.includes(term);
    });
    grid.replaceChildren();
    matches.forEach(item => {
      const card = document.createElement("article");
      card.className = "product-card";
      const art = document.createElement("div");
      art.className = "card-art";
      art.style.setProperty("--art-glow", item.glow);
      art.setAttribute("role","img");
      art.setAttribute("aria-label", item.name[language] + " illustration");
      const illustration = document.createElement("img");
      illustration.className = "card-illustration";
      illustration.src = item.image;
      illustration.alt = "";
      illustration.loading = "lazy";
      illustration.decoding = "async";
      art.append(illustration);
      const body = document.createElement("div");
      body.className = "card-body";
      const kicker = document.createElement("span");
      kicker.className = "card-kicker";
      kicker.textContent = item.category;
      const title = document.createElement("h3");
      title.textContent = item.name[language];
      const desc = document.createElement("p");
      desc.textContent = item.description[language];
      const footer = document.createElement("div");
      footer.className = "card-footer";
      const status = document.createElement("span");
      status.className = "status";
      status.textContent = item.status[language];
      const link = document.createElement("a");
      link.className = "card-link";
      link.textContent = item.href ? (language === "bn" ? "খুলুন ↗" : "Open ↗") : (language === "bn" ? "শিগগিরই" : "Coming soon");
      if (item.href) {
        link.href = item.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      } else {
        link.href = "#access";
        link.setAttribute("aria-disabled","true");
        link.addEventListener("click", event => event.preventDefault());
      }
      footer.append(status,link);
      body.append(kicker,title,desc,footer);
      card.append(art,body);
      grid.append(card);
    });
    empty.hidden = matches.length !== 0;
  }

  fetch("./products.json")
    .then(response => { if (!response.ok) throw new Error("catalog unavailable"); return response.json(); })
    .then(data => { products = data.products; renderProducts(); })
    .catch(() => { empty.hidden = false; empty.textContent = "Catalog unavailable. Check the local products.json file."; });

  document.getElementById("search-form").addEventListener("submit", event => {
    event.preventDefault();
    renderProducts(search.value);
    document.getElementById("products").scrollIntoView({behavior:"smooth"});
  });
  search.addEventListener("input", () => renderProducts(search.value));
  headerSearch.addEventListener("click", () => {
    search.focus();
    document.getElementById("home").scrollIntoView({behavior:"smooth"});
  });
  langToggle.addEventListener("click", () => setLanguage(language === "en" ? "bn" : "en"));
  toggle.addEventListener("click", () => {
    const expanded = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!expanded));
    nav.classList.toggle("is-open", !expanded);
  });
  nav.addEventListener("click", event => {
    if (event.target.closest("a")) {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded","false");
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded","false");
      toggle.focus();
    }
  });
  setLanguage("en");
})();