(() => {
  "use strict";
  const TOKEN_KEY = "trtt-racing-session-v1";
  const SAVE_KEY = "trtt-world-racing-v1";
  const STATIC_PREVIEW = window.location.hostname.endsWith(".github.io");
  const $ = (tag, attrs = {}, text = "") => {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([key, value]) => key === "className" ? node.className = value : node.setAttribute(key, value));
    if (text) node.textContent = text;
    return node;
  };
  const token = () => sessionStorage.getItem(TOKEN_KEY) || "";
  const api = async (path, options = {}) => {
    const response = await fetch(path, {
      ...options,
      headers: { "content-type": "application/json", ...(token() ? { authorization: "Bearer " + token() } : {}), ...(options.headers || {}) }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Request failed (" + response.status + ")");
    return data;
  };
  const localSave = () => {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch { return null; }
  };
  const setStatus = (node, message, error = false) => {
    node.textContent = message;
    node.classList.toggle("cloud-error", error);
  };
  function mountAccount() {
    const host = document.querySelector("#view-profile .profile-layout");
    if (!host) return;
    const panel = $("section", { className: "panel cloud-panel", "aria-labelledby": "cloud-title" });
    panel.append($("span", { className: "eyebrow" }, "CONNECTED DRIVER SERVICES"));
    panel.append($("h2", { id: "cloud-title" }, "Your cloud garage."));
    const status = $("p", { className: "cloud-status", role: "status", "aria-live": "polite" }, "Sign in to sync your driver progress across devices.");
    panel.append(status);
    if (STATIC_PREVIEW) {
      panel.append($("p", { className: "muted cloud-privacy" }, "Static live preview: local racing and device save are available. Driver accounts, cloud sync and the global online leaderboard need a separately hosted API and database; they are not active on this preview."));
      host.append(panel);
      return;
    }
    const form = $("form", { className: "cloud-form" });
    const name = $("input", { name: "displayName", maxlength: "20", autocomplete: "nickname", placeholder: "Driver callsign", "aria-label": "Driver callsign" });
    const email = $("input", { name: "email", type: "email", required: "required", maxlength: "254", autocomplete: "email", placeholder: "Email address", "aria-label": "Email address" });
    const password = $("input", { name: "password", type: "password", required: "required", minlength: "12", maxlength: "128", autocomplete: "current-password", placeholder: "Password (12+ characters)", "aria-label": "Password" });
    const mode = $("input", { type: "hidden", name: "mode", value: "login" });
    const fields = $("div", { className: "cloud-fields" });
    fields.append(name, email, password, mode);
    const submit = $("button", { className: "btn btn-primary", type: "submit" }, "SIGN IN");
    const toggle = $("button", { className: "btn btn-ghost", type: "button" }, "CREATE ACCOUNT");
    form.append(fields, submit, toggle);
    const actions = $("div", { className: "cloud-actions" });
    const save = $("button", { className: "btn btn-primary", type: "button" }, "BACK UP MY PROGRESS");
    const restore = $("button", { className: "btn btn-ghost", type: "button" }, "RESTORE CLOUD SAVE");
    const signout = $("button", { className: "btn btn-ghost", type: "button" }, "SIGN OUT");
    actions.append(save, restore, signout);
    const privacy = $("p", { className: "muted cloud-privacy" }, "Cloud features require a configured TRTT Racing API and database. Passwords are never stored in this browser. Your session token stays in this tab and is cleared when you close it.");
    panel.append(form, actions, privacy);
    host.append(panel);
    let creating = false;
    function renderAuth() {
      const signedIn = Boolean(token());
      form.hidden = signedIn;
      actions.hidden = !signedIn;
      name.hidden = !creating;
      submit.textContent = creating ? "CREATE DRIVER ACCOUNT" : "SIGN IN";
      toggle.textContent = creating ? "I ALREADY HAVE AN ACCOUNT" : "CREATE ACCOUNT";
      password.autocomplete = creating ? "new-password" : "current-password";
      if (signedIn) setStatus(status, "Signed in. Cloud backup and restore are ready.");
    }
    toggle.addEventListener("click", () => { creating = !creating; renderAuth(); });
    form.addEventListener("submit", async event => {
      event.preventDefault();
      submit.disabled = true;
      setStatus(status, creating ? "Creating your driver account…" : "Signing in…");
      try {
        const payload = { email: email.value.trim(), password: password.value };
        if (creating) payload.displayName = name.value.trim() || "Racing Driver";
        const result = await api(creating ? "/api/auth/register" : "/api/auth/login", { method: "POST", body: JSON.stringify(payload) });
        sessionStorage.setItem(TOKEN_KEY, result.token);
        password.value = "";
        setStatus(status, "Welcome, " + result.user.displayName + ". You are signed in.");
        renderAuth();
        refreshBoard();
      } catch (error) { setStatus(status, error.message, true); }
      finally { submit.disabled = false; }
    });
    save.addEventListener("click", async () => {
      const data = localSave();
      if (!data) return setStatus(status, "No local progress was found to back up.", true);
      save.disabled = true;
      try {
        const result = await api("/api/save", { method: "PUT", body: JSON.stringify({ save: data }) });
        setStatus(status, "Cloud backup complete · " + new Date(result.updatedAt).toLocaleString());
      } catch (error) { setStatus(status, error.message, true); }
      finally { save.disabled = false; }
    });
    restore.addEventListener("click", async () => {
      if (!confirm("Replace progress on this device with your cloud save? This cannot be undone.")) return;
      restore.disabled = true;
      try {
        const result = await api("/api/save");
        if (!result.save) return setStatus(status, "No cloud save exists for this account yet.");
        localStorage.setItem(SAVE_KEY, JSON.stringify(result.save));
        setStatus(status, "Cloud save restored. Reload the page to refresh every game screen.");
      } catch (error) { setStatus(status, error.message, true); }
      finally { restore.disabled = false; }
    });
    signout.addEventListener("click", () => { sessionStorage.removeItem(TOKEN_KEY); renderAuth(); setStatus(status, "Signed out. Local game progress remains on this device."); });
    renderAuth();
  }

  function mountGlobalBoard() {
    const host = document.querySelector("#view-leaderboard .leaderboard-panel");
    if (!host) return;
    const section = $("section", { className: "global-board", "aria-labelledby": "global-board-title" });
    const heading = $("div", { className: "global-board-heading" });
    heading.append($("h2", { id: "global-board-title" }, "Global driver grid"));
    const refresh = $("button", { className: "btn btn-ghost", type: "button" }, "REFRESH");
    if (!STATIC_PREVIEW) heading.append(refresh);
    const note = $("p", { className: "muted" }, "Community scores are player-submitted and are not anti-cheat verified.");
    const table = $("div", { className: "global-board-table", role: "table", "aria-label": "Global racing leaderboard" });
    const message = $("p", { className: "cloud-status", role: "status", "aria-live": "polite" }, STATIC_PREVIEW ? "Online leaderboard is not connected in this static preview. Race locally and your device progress will be saved here." : "Loading global standings…");
    if (STATIC_PREVIEW) {
      section.append(heading, note, message);
      host.append(section);
      return;
    }
    const submit = $("button", { className: "btn btn-primary", type: "button" }, "SUBMIT LATEST RACE");
    section.append(heading, note, message, table, submit);
    host.append(section);
    async function refreshBoard() {
      try {
        const result = await api("/api/leaderboard");
        table.replaceChildren();
        (result.entries || []).forEach((entry, index) => {
          const row = $("div", { className: "global-board-row", role: "row" });
          row.append($("span", { role: "cell" }, String(index + 1).padStart(2, "0")));
          row.append($("strong", { role: "cell" }, entry.display_name || "Driver"));
          row.append($("span", { role: "cell" }, String(entry.track_id || "").toUpperCase()));
          row.append($("b", { role: "cell" }, Number(entry.score || 0).toLocaleString() + " PTS"));
          table.append(row);
        });
        setStatus(message, result.entries?.length ? "Global standings updated." : "No global scores yet. Be the first driver.");
      } catch (error) { setStatus(message, error.message, true); }
    }
    refresh.addEventListener("click", refreshBoard);
    submit.addEventListener("click", async () => {
      if (!token()) return setStatus(message, "Sign in from your Driver Profile before submitting a score.", true);
      const data = localSave();
      const last = data?.races?.at(-1);
      if (!last?.trackId || !last?.carId || !last?.durationMs) return setStatus(message, "Complete a race on this device first.", true);
      submit.disabled = true;
      try {
        await api("/api/leaderboard", { method: "POST", body: JSON.stringify({ score: last.score, distanceM: Math.round(last.distance * 1000), durationMs: last.durationMs, trackId: last.trackId, carId: last.carId }) });
        setStatus(message, "Race submitted to the community grid.");
        await refreshBoard();
      } catch (error) { setStatus(message, error.message, true); }
      finally { submit.disabled = false; }
    });
    refreshBoard();
  }
  function refreshBoard() {
    const button = document.querySelector(".global-board-heading button");
    if (button) button.click();
  }
  mountAccount();
  mountGlobalBoard();
})();
