import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync(
  new URL("../migrations/20261209141000_owner_cloud_memory_service_role_rpc.sql", import.meta.url),
  "utf8",
);
const edgeFunction = readFileSync(
  new URL("../functions/owner-cloud-memory/index.ts", import.meta.url),
  "utf8",
);

const rpcNames = [
  "owner_cloud_memory_is_owner",
  "owner_cloud_memory_list",
  "owner_cloud_memory_get",
  "owner_cloud_memory_upsert",
  "owner_cloud_memory_archive",
  "owner_cloud_memory_audit",
];

test("all owner RPC wrappers are SECURITY INVOKER", () => {
  for (const name of rpcNames) {
    const declaration = migration.match(
      new RegExp(`create or replace function public\\.${name}\\b([\\s\\S]*?)(?=\\n\\$\\$;)`, "i"),
    );
    assert.ok(declaration, `missing SQL wrapper: ${name}`);
    assert.match(declaration[1], /security invoker/i, `${name} must not elevate privileges`);
    assert.doesNotMatch(declaration[1], /security definer/i);
  }
});

test("RPC execution is denied to public, anon and authenticated and granted to service_role", () => {
  for (const name of rpcNames) {
    assert.match(migration, new RegExp(`revoke all on function public\\.${name}\\b[^;]*from public, anon, authenticated`, "i"));
    assert.match(migration, new RegExp(`grant execute on function public\\.${name}\\b[^;]*to service_role`, "i"));
  }
});

test("Edge Function uses public RPC wrappers and never exposes the memory schema through PostgREST", () => {
  for (const name of rpcNames) {
    assert.ok(edgeFunction.includes(`"${name}"`), `Edge Function must call ${name}`);
  }
  assert.doesNotMatch(edgeFunction, /\\.schema\\(["']memory["']\\)/);
  assert.match(edgeFunction, /auth\\.getUser\\(token\\)/);
});

test("migration does not grant direct table access or expose the private schema", () => {
  assert.doesNotMatch(migration, /grant\\s+(select|insert|update|delete|all)\\s+on\\s+(table\\s+)?memory\\./i);
  assert.doesNotMatch(migration, /alter\\s+schema\\s+memory\\s+.*expose/i);
});
