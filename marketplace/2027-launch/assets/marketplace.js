(() => {
  "use strict";
  const list = document.querySelector("#listings");
  const search = document.querySelector("#search");
  const count = document.querySelector("#listing-count");
  const filters = [...document.querySelectorAll("[data-filter]")];
  let catalogue = [];
  let activeFilter = "all";

  function node(tag, className, value) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (value !== undefined) el.textContent = value;
    return el;
  }

  function link(label, href, primary = false) {
    const a = node("a", primary ? "action primary" : "action", label);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }

  function render() {
    const term = search.value.trim().toLowerCase();
    const shown = catalogue.filter(item => {
      const matchesCategory = activeFilter === "all" || item.category === activeFilter;
      const haystack = [item.name, item.summary, item.status, ...(item.tags || [])].join(" ").toLowerCase();
      return matchesCategory && haystack.includes(term);
    });
    count.textContent = shown.length + " of " + catalogue.length + " listings";
    list.replaceChildren();
    if (!shown.length) {
      list.append(node("p", "empty", "No listings match this search."));
      return;
    }
    for (const item of shown) {
      const card = node("article", "listing");
      const top = node("div", "listing-top");
      top.append(node("span", "category", item.categoryLabel));
      top.append(node("span", "status", item.status));
      card.append(top, node("h3", "", item.name), node("p", "", item.summary));
      card.append(node("p", "detail", item.detail));
      const actions = node("div", "listing-actions");
      actions.append(link("Product details", item.detailsUrl, true));
      if (item.sourceUrl) actions.append(link("Source code", item.sourceUrl));
      if (item.workspaceUrl) actions.append(link("Workspace record", item.workspaceUrl));
      card.append(actions);
      list.append(card);
    }
  }

  filters.forEach(button => button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filters.forEach(item => item.classList.toggle("is-active", item === button));
    render();
  }));
  search.addEventListener("input", render);

  fetch("./catalog.json")
    .then(response => {
      if (!response.ok) throw new Error("Catalogue request failed");
      return response.json();
    })
    .then(data => {
      catalogue = Array.isArray(data.listings) ? data.listings : [];
      render();
    })
    .catch(() => {
      count.textContent = "Catalogue unavailable";
      list.replaceChildren(node("p", "empty", "The catalogue data could not be loaded. Please open the source README."));
    });
})();
