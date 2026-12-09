import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { OWNER_EMAIL, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, isOwnerEmail, parseMemoryJson, invokeMemoryFunction } from "./memory-client.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});
const $ = (id) => document.getElementById(id);
const state = { user: null, records: [], selected: null, activeTab: "records", apiVerified: false };

function message(text, kind = "info") {
  const node = $("global-message");
  node.textContent = text;
  node.dataset.kind = kind;
}
function setApiStatus(ok, label) {
  state.apiVerified = ok;
  const chip = $("api-status");
  chip.textContent = "API · " + label;
  chip.classList.toggle("ok", ok);
  $("security-api").textContent = label;
}
function setAuthStatus(ok, label) {
  $("auth-indicator").classList.toggle("ok", ok);
  $("auth-label").textContent = label;
  $("security-auth").textContent = label;
}
function showLogin(note = "") {
  $("login-panel").hidden = false;
  $("console-panel").hidden = true;
  $("login-message").textContent = note;
  setAuthStatus(false, "Signed out");
}
function showConsole(user) {
  state.user = user;
  $("login-panel").hidden = true;
  $("console-panel").hidden = false;
  $("owner-identity").textContent = user.email;
  $("current-origin").textContent = window.location.origin;
  setAuthStatus(true, "Owner verified");
}
function safeText(value) {
  return value == null ? "" : String(value);
}
function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? safeText(value) : date.toLocaleString();
}
function emptyNode(parent, text) {
  const div = document.createElement("div");
  div.className = "empty";
  div.textContent = text;
  parent.replaceChildren(div);
}
async function ownerFromSession(session) {
  if (!session?.access_token) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user || !isOwnerEmail(data.user.email)) {
    await supabase.auth.signOut();
    return null;
  }
  return data.user;
}
async function call(action, fields) {
  const result = await invokeMemoryFunction(supabase, action, fields);
  setApiStatus(true, "CONNECTED");
  return result;
}
async function refreshRecords() {
  const list = $("records-list");
  list.innerHTML = '<div class="empty">Loading records…</div>';
  try {
    const result = await call("list");
    state.records = Array.isArray(result.records) ? result.records : [];
    renderRecords();
    if (!state.records.length) $("record-detail").innerHTML = '<div class="empty">No memory records yet. Use New / Edit to save an owner-approved memory.</div>';
  } catch (error) {
    emptyNode(list, error.message);
    setApiStatus(false, "BLOCKED");
    message("Could not load memory records: " + error.message, "error");
  }
}
function renderRecords() {
  const list = $("records-list");
  const query = $("record-search").value.trim().toLowerCase();
  const classification = $("classification-filter").value;
  const status = $("status-filter").value;
  const rows = state.records.filter((record) => {
    const haystack = [record.namespace, record.record_key, record.summary].join(" ").toLowerCase();
    return (!query || haystack.includes(query)) &&
      (!classification || record.classification === classification) &&
      (!status || record.status === status);
  });
  if (!rows.length) return emptyNode(list, state.records.length ? "No records match these filters." : "No records stored yet.");
  list.replaceChildren();
  rows.forEach((record) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "record-item" + (state.selected?.id === record.id ? " selected" : "");
    const title = document.createElement("strong");
    title.textContent = record.summary || record.record_key;
    const sub = document.createElement("small");
    sub.textContent = record.namespace + " / " + record.record_key;
    const meta = document.createElement("span");
    meta.className = "record-meta";
    [record.classification, record.status, "v" + record.version].forEach((value) => {
      const pill = document.createElement("span");
      pill.className = "pill";
      pill.textContent = safeText(value);
      meta.append(pill);
    });
    button.append(title, sub, meta);
    button.addEventListener("click", () => selectRecord(record));
    list.append(button);
  });
}
async function selectRecord(record) {
  state.selected = record;
  renderRecords();
  const detail = $("record-detail");
  detail.textContent = "Loading record details…";
  try {
    const result = await call("get", { namespace: record.namespace, record_key: record.record_key });
    state.selected = result.record;
    renderRecordDetail(result.record, result.versions || []);
    renderRecords();
  } catch (error) {
    emptyNode(detail, error.message);
  }
}
function renderRecordDetail(record, versions) {
  const detail = $("record-detail");
  detail.replaceChildren();
  const title = document.createElement("h3");
  title.textContent = record.summary || record.record_key;
  const meta = document.createElement("p");
  meta.className = "tiny";
  meta.textContent = record.namespace + " / " + record.record_key + " · " + record.classification + " · " + record.status + " · updated " + formatDate(record.updated_at);
  const actions = document.createElement("div");
  actions.className = "detail-actions";
  const edit = document.createElement("button");
  edit.className = "quiet";
  edit.textContent = "Edit as new version";
  edit.addEventListener("click", () => loadEditor(record));
  actions.append(edit);
  if (record.status !== "archived") {
    const archive = document.createElement("button");
    archive.className = "quiet";
    archive.textContent = "Archive record";
    archive.addEventListener("click", () => archiveRecord(record));
    actions.append(archive);
  }
  const contentTitle = document.createElement("p");
  contentTitle.className = "eyebrow";
  contentTitle.textContent = "CURRENT CONTENT";
  const pre = document.createElement("pre");
  pre.textContent = JSON.stringify(record.content, null, 2);
  const versionTitle = document.createElement("p");
  versionTitle.className = "eyebrow";
  versionTitle.textContent = "VERSION HISTORY (" + versions.length + ")";
  detail.append(title, meta, actions, contentTitle, pre, versionTitle);
  if (!versions.length) {
    const none = document.createElement("p");
    none.className = "tiny";
    none.textContent = "No version snapshots returned.";
    detail.append(none);
  }
  versions.forEach((version) => {
    const row = document.createElement("div");
    row.className = "version";
    const heading = document.createElement("strong");
    heading.textContent = "Version " + version.version + " · " + formatDate(version.created_at);
    const summary = document.createElement("p");
    summary.className = "tiny";
    summary.textContent = version.summary + (version.change_reason ? " — " + version.change_reason : "");
    row.append(heading, summary);
    detail.append(row);
  });
}
function loadEditor(record) {
  $("namespace").value = record.namespace || "";
  $("record-key").value = record.record_key || "";
  $("summary").value = record.summary || "";
  $("content-json").value = JSON.stringify(record.content ?? {}, null, 2);
  $("classification").value = record.classification || "internal";
  $("change-reason").value = "Owner edit";
  $("editor-title").textContent = "Edit memory";
  switchTab("editor");
}
async function archiveRecord(record) {
  if (!window.confirm("Archive this record? It will be retained with version and audit history. No data will be deleted.")) return;
  try {
    await call("archive", { namespace: record.namespace, record_key: record.record_key });
    message("Record archived and audit event recorded.");
    state.selected = null;
    await refreshRecords();
  } catch (error) {
    message("Archive failed: " + error.message, "error");
  }
}
async function refreshAudit() {
  const list = $("audit-list");
  list.textContent = "Loading audit events…";
  try {
    const result = await call("audit");
    const events = Array.isArray(result.events) ? result.events : [];
    if (!events.length) return emptyNode(list, "No audit events recorded yet.");
    list.replaceChildren();
    events.forEach((event) => {
      const row = document.createElement("div");
      row.className = "audit-event";
      const time = document.createElement("time");
      time.textContent = formatDate(event.created_at);
      const body = document.createElement("div");
      const heading = document.createElement("strong");
      heading.textContent = safeText(event.event_type) + " · " + safeText(event.actor);
      const description = document.createElement("p");
      description.textContent = JSON.stringify(event.details || {});
      body.append(heading, description);
      row.append(time, body);
      list.append(row);
    });
  } catch (error) {
    emptyNode(list, error.message);
    setApiStatus(false, "BLOCKED");
  }
}
function switchTab(name) {
  state.activeTab = name;
  document.querySelectorAll(".tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.tab === name));
  document.querySelectorAll(".tab-panel").forEach((panel) => { panel.hidden = panel.id !== "tab-" + name; });
  if (name === "audit") refreshAudit();
}
function clearEditor() {
  $("memory-form").reset();
  $("content-json").value = '{\n  "note": ""\n}';
  $("editor-title").textContent = "Create memory";
  $("json-error").textContent = "";
}
async function submitMemory(event) {
  event.preventDefault();
  $("json-error").textContent = "";
  const parsed = parseMemoryJson($("content-json").value);
  if (!parsed.ok) {
    $("json-error").textContent = "Invalid JSON: " + parsed.error;
    return;
  }
  const button = $("memory-form").querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    const result = await call("upsert", {
      namespace: $("namespace").value.trim(),
      record_key: $("record-key").value.trim(),
      summary: $("summary").value.trim(),
      content: parsed.value,
      classification: $("classification").value,
      change_reason: $("change-reason").value.trim() || "Owner-approved memory update"
    });
    message("Saved successfully. Version " + (result.record?.version ?? "created") + " confirmed by the memory API.");
    clearEditor();
    await refreshRecords();
    switchTab("records");
    if (result.record) await selectRecord(result.record);
  } catch (error) {
    message("Save failed: " + error.message, "error");
  } finally {
    button.disabled = false;
  }
}
async function start() {
  $("login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = $("owner-email").value.trim().toLowerCase();
    if (!isOwnerEmail(email)) {
      $("login-message").textContent = "This console accepts only the configured owner email.";
      return;
    }
    const button = $("login-form").querySelector("button");
    button.disabled = true;
    $("login-message").textContent = "Requesting secure sign-in link…";
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: OWNER_EMAIL,
        options: { shouldCreateUser: false, emailRedirectTo: window.location.origin + window.location.pathname }
      });
      if (error) throw error;
      $("login-message").textContent = "If the verified owner account exists, a one-time sign-in link has been sent. Check the owner inbox.";
    } catch (error) {
      $("login-message").textContent = "Sign-in request failed: " + error.message;
    } finally {
      button.disabled = false;
    }
  });
  $("signout-button").addEventListener("click", async () => {
    await supabase.auth.signOut();
    state.user = null;
    state.records = [];
    state.selected = null;
    setApiStatus(false, "NOT TESTED");
    showLogin("You have signed out.");
  });
  document.querySelectorAll(".tab").forEach((tab) => tab.addEventListener("click", () => switchTab(tab.dataset.tab)));
  $("refresh-records").addEventListener("click", refreshRecords);
  $("refresh-audit").addEventListener("click", refreshAudit);
  $("record-search").addEventListener("input", renderRecords);
  $("classification-filter").addEventListener("change", renderRecords);
  $("status-filter").addEventListener("change", renderRecords);
  $("memory-form").addEventListener("submit", submitMemory);
  $("clear-editor").addEventListener("click", clearEditor);

  // Keep the auth event callback synchronous; Supabase warns against awaiting
  // other Supabase calls inside onAuthStateChange because it can deadlock the auth lock.
  supabase.auth.onAuthStateChange((_event, session) => {
    Promise.resolve().then(async () => {
      const user = await ownerFromSession(session);
      if (!user) {
        state.user = null;
        setApiStatus(false, "NOT TESTED");
        showLogin("Sign in with the authorized owner account to unlock the vault.");
        return;
      }
      showConsole(user);
      await refreshRecords();
    }).catch((error) => {
      setApiStatus(false, "BLOCKED");
      showLogin("Authentication check failed: " + error.message);
    });
  });
  const { data: sessionData } = await supabase.auth.getSession();
  const user = await ownerFromSession(sessionData.session);
  if (user) {
    showConsole(user);
    await refreshRecords();
  } else {
    showLogin("Owner sign-in is required. No records are loaded before authentication.");
  }
}
start().catch((error) => {
  showLogin("Console initialization failed: " + error.message);
  setApiStatus(false, "BLOCKED");
});