import {readFile,mkdir,writeFile} from "node:fs/promises";
import {dirname,resolve} from "node:path";

export function reconcileCoreRepositories(registry, inventory) {
  if (!Array.isArray(registry?.repositories) || registry.repositories.length !== 9) {
    throw new Error("Desired-state registry must contain exactly nine repositories");
  }
  if (!Array.isArray(inventory?.repositories)) {
    throw new Error("Observed inventory must contain a repositories array");
  }
  const expected = registry.repositories.map((item) => item.repository);
  if (new Set(expected).size !== expected.length) {
    throw new Error("Desired-state registry contains duplicate repository identities");
  }
  const observed = new Map();
  for (const record of inventory.repositories) {
    if (typeof record?.full_name !== "string") continue;
    const matches = observed.get(record.full_name) ?? [];
    matches.push(record);
    observed.set(record.full_name, matches);
  }
  const entries = expected.map((fullName) => {
    const matches = observed.get(fullName) ?? [];
    if (matches.length === 0) return { repository: fullName, status: "MISSING" };
    if (matches.length > 1) return { repository: fullName, status: "DUPLICATE", observed_count: matches.length };
    const record = matches[0];
    const expectedOwner = fullName.split("/")[0];
    if (record.owner && record.owner.toLowerCase() !== expectedOwner.toLowerCase()) {
      return { repository: fullName, status: "OWNER_MISMATCH", observed_owner: record.owner };
    }
    return {
      repository: fullName,
      status: "FOUND",
      visibility: record.visibility ?? "unknown",
      default_branch: record.default_branch ?? null,
      fork: typeof record.fork === "boolean" ? record.fork : null,
      provenance: record.classification ?? "unknown"
    };
  });
  const counts = Object.fromEntries(["FOUND","MISSING","DUPLICATE","OWNER_MISMATCH"].map((status) => [status, entries.filter((entry) => entry.status === status).length]));
  return {
    schema_version: 1,
    registry_id: registry.registry_id,
    owner: registry.owner,
    expected_count: expected.length,
    observed_core_count: counts.FOUND,
    counts,
    overall: counts.MISSING + counts.DUPLICATE + counts.OWNER_MISMATCH === 0 ? "RECONCILED" : "DRIFT_DETECTED",
    runtime_integration: "NOT_TESTED",
    entries
  };
}

async function main() {
  const registryPath = resolve(process.env.DRDK_DESIRED_STATE_PATH || "registry/desired-state-nine-core-repositories.json");
  const inventoryPath = resolve(process.env.DRDK_INVENTORY_INPUT || "inventory/live-repository-network-inventory.json");
  const outputPath = resolve(process.env.DRDK_CORE_RECONCILIATION_OUTPUT || "inventory/core-repository-reconciliation.json");
  const registry = JSON.parse(await readFile(registryPath, "utf8"));
  const inventory = JSON.parse(await readFile(inventoryPath, "utf8"));
  const report = reconcileCoreRepositories(registry, inventory);
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, JSON.stringify(report, null, 2) + "\\n");
  process.stdout.write(JSON.stringify({ overall: report.overall, counts: report.counts, output: outputPath }, null, 2) + "\\n");
  if (report.overall !== "RECONCILED") process.exitCode = 1;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1])) {
  main().catch((error) => { process.stderr.write("Core repository reconciliation failed: " + error.message + "\\n"); process.exitCode = 1; });
}
