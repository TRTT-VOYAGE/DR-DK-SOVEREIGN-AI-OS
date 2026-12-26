const FIELD_NAMES = new Set(["Lineage-Mode", "Parent-Loop", "Claimed-Loop", "Claimed-Files"]);
const blocked = reason => ({ status: "BLOCKED", reason });

export function parseTruthGuardContract(body) {
  if (typeof body !== "string") return { error: "PR body is unavailable" };
  const values = new Map();
  for (const line of body.split(/\r?\n/)) {
    const match = line.match(/^\s*(Lineage-Mode|Parent-Loop|Claimed-Loop|Claimed-Files)\s*:\s*(.*?)\s*$/i);
    if (!match) continue;
    const key = [...FIELD_NAMES].find(name => name.toLowerCase() === match[1].toLowerCase());
    if (values.has(key)) return { error: `Duplicate field: ${key}` };
    values.set(key, match[2]);
  }
  const mode = values.get("Lineage-Mode");
  if (!mode || !["root", "child", "maintenance"].includes(mode)) return { error: "Missing or invalid Lineage-Mode" };
  if (!values.has("Claimed-Files") || !/^\d+$/.test(values.get("Claimed-Files"))) return { error: "Missing or invalid Claimed-Files" };
  const claimedFiles = Number(values.get("Claimed-Files"));
  if (!Number.isSafeInteger(claimedFiles) || claimedFiles < 1) return { error: "Claimed-Files must be a positive safe integer" };
  if (mode === "root" || mode === "child") {
    if (!values.has("Claimed-Loop") || !/^\d{3}(?:-[A-Z]+)?$/.test(values.get("Claimed-Loop"))) return { error: "Missing or invalid Claimed-Loop" };
  } else if (values.has("Claimed-Loop") || values.has("Parent-Loop")) {
    return { error: "Maintenance mode must not claim product lineage" };
  }
  if (mode === "child") {
    if (!/^#\d+$/.test(values.get("Parent-Loop") || "")) return { error: "Child mode requires Parent-Loop: #<PR number>" };
  } else if (mode === "root" && values.has("Parent-Loop")) {
    return { error: "Root mode must not declare Parent-Loop" };
  }
  return { contract: { mode, parentPr: mode === "child" ? Number(values.get("Parent-Loop").slice(1)) : null, claimedLoop: values.get("Claimed-Loop") || null, claimedFiles } };
}

export function pathMatchesAllowlist(path, allowlist) {
  if (typeof path !== "string" || !Array.isArray(allowlist) || allowlist.length === 0) return false;
  return allowlist.some(entry => {
    if (typeof entry !== "string" || !entry || entry.includes("..")) return false;
    if (entry.endsWith("/**")) return path.startsWith(entry.slice(0, -2));
    return path === entry;
  });
}

// parentResolution must come from the single approved lineage resolver.
// This guard validates its output; it does not implement a second numbering algorithm.
export function evaluateTruthGuard({ body, changedPaths, parentResolution, maintenanceAllowlist }) {
  const parsed = parseTruthGuardContract(body);
  if (parsed.error) return blocked(parsed.error);
  if (!Array.isArray(changedPaths) || changedPaths.length === 0 || changedPaths.some(p => typeof p !== "string" || !p)) return blocked("Changed-file diff is unavailable or invalid");
  if (new Set(changedPaths).size !== changedPaths.length) return blocked("Changed-file diff contains duplicate paths");
  const c = parsed.contract;
  if (c.claimedFiles !== changedPaths.length) return blocked(`Claimed-Files ${c.claimedFiles} does not match actual diff count ${changedPaths.length}`);
  if (c.mode === "maintenance") {
    if (!Array.isArray(maintenanceAllowlist) || maintenanceAllowlist.length === 0) return blocked("Maintenance allowlist is missing; fail closed");
    const denied = changedPaths.filter(path => !pathMatchesAllowlist(path, maintenanceAllowlist));
    if (denied.length) return blocked(`Maintenance path outside allowlist: ${denied.join(", ")}`);
    return { status: "POLICY_PASS_NO_LINEAGE", reason: "Allowed maintenance paths; excluded from product lineage" };
  }
  if (c.mode === "root") return c.claimedLoop === "001" ? { status: "PASS", mode: "root", loop: "001" } : blocked("Root loop must be 001");
  if (!parentResolution || parentResolution.status !== "resolved" || !Number.isSafeInteger(parentResolution.parentPr)) return blocked("Parent lookup failed or parent lineage entry is missing; fail closed");
  if (parentResolution.parentPr !== c.parentPr) return blocked("Resolved parent PR does not match declared Parent-Loop");
  if (typeof parentResolution.expectedLoop !== "string" || !/^\d{3}(?:-[A-Z]+)?$/.test(parentResolution.expectedLoop)) return blocked("Shared lineage resolver returned no valid expected loop");
  if (c.claimedLoop !== parentResolution.expectedLoop) return blocked(`Claimed-Loop ${c.claimedLoop} does not match parent-derived ${parentResolution.expectedLoop}`);
  return { status: "PASS", mode: "child", loop: parentResolution.expectedLoop };
}
