import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const LIFECYCLE = new Set(["CAPTURED","MAPPED","BUILDING","TESTED","OWNER_DECLARED_LIVE","LIVE_VERIFIED","PAUSED","NEEDS_OWNER_DECISION","DUPLICATE_CANDIDATE","REJECTED"]);
export const EVIDENCE = new Set(["NOT_VERIFIED","CI_ONLY","STAGING_VERIFIED","PRODUCTION_VERIFIED"]);

export function validateCatalog(catalog) {
  const errors = [];
  if (!catalog || typeof catalog !== "object" || Array.isArray(catalog)) return ["catalog must be an object"];
  if (catalog.schema_version !== "1.0.0") errors.push("schema_version must be 1.0.0");
  if (catalog.catalog_id !== "DRDK-IDEA-CATALOG-001") errors.push("catalog_id is invalid");
  if (!Array.isArray(catalog.records) || catalog.records.length === 0) return [...errors, "records must be a non-empty array"];
  const ids = new Set(); const slugs = new Set();
  for (const [i, item] of catalog.records.entries()) {
    const p = "records[" + i + "]";
    if (!item || typeof item !== "object") { errors.push(p + " must be an object"); continue; }
    for (const key of ["id","slug","name","problem","target_repository","lifecycle_status","evidence_status"]) if (typeof item[key] !== "string" || !item[key].trim()) errors.push(p + "." + key + " is required");
    if (item.id) { if (ids.has(item.id)) errors.push("duplicate id: " + item.id); ids.add(item.id); }
    if (item.slug) { if (slugs.has(item.slug)) errors.push("duplicate slug: " + item.slug); slugs.add(item.slug); }
    if (item.lifecycle_status && !LIFECYCLE.has(item.lifecycle_status)) errors.push(p + ".lifecycle_status is invalid");
    if (item.evidence_status && !EVIDENCE.has(item.evidence_status)) errors.push(p + ".evidence_status is invalid");
    if (!item.source || typeof item.source.type !== "string" || typeof item.source.path !== "string" || !item.source.path.trim()) errors.push(p + ".source.type and source.path are required");
    if (item.lifecycle_status === "LIVE_VERIFIED" && item.evidence_status !== "PRODUCTION_VERIFIED") errors.push(p + ": LIVE_VERIFIED requires PRODUCTION_VERIFIED");
    if (item.evidence_status === "PRODUCTION_VERIFIED" && item.lifecycle_status !== "LIVE_VERIFIED") errors.push(p + ": PRODUCTION_VERIFIED requires LIVE_VERIFIED");
    if (item.lifecycle_status === "OWNER_DECLARED_LIVE" && item.evidence_status === "PRODUCTION_VERIFIED") errors.push(p + ": owner declaration cannot substitute for production verification");
    if (item.target_repository && !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(item.target_repository)) errors.push(p + ".target_repository must be owner/name");
  }
  return errors;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2] || "registry/idea-catalog.json";
  try { const data = JSON.parse(fs.readFileSync(file, "utf8")); const errors = validateCatalog(data);
    if (errors.length) { console.error("Idea catalog validation: FAIL"); errors.forEach(e => console.error("- " + e)); process.exitCode = 1; }
    else console.log("Idea catalog validation: PASS (" + data.records.length + " records)");
  } catch (e) { console.error("Idea catalog validation: FAIL — " + e.message); process.exitCode = 1; }
}
