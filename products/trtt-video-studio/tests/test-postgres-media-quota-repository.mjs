import test from "node:test";
import assert from "node:assert/strict";
import { createPostgresMediaQuotaRepository } from "../prototype/postgres-media-quota-repository.mjs";

const tenant = "tenant-a";
const quotaRow = (overrides = {}) => ({
  tenant_id:tenant,limit_bytes:"1000",used_bytes:"100",reserved_bytes:"50",
  updated_at:"2026-12-03T10:00:00.000Z",...overrides
});
const reservationRow = (status = "reserved", overrides = {}) => ({
  tenant_id:tenant,reservation_id:"asset-1",project_id:"project-a",
  bytes:"200",status,...overrides
});

function harness(responses = []) {
  const calls = [];
  let index = 0;
  let released = 0;
  const client = {
    async query(sql, values = []) {
      calls.push({sql:String(sql),values});
      const text = String(sql).trim();
      if (["BEGIN","COMMIT","ROLLBACK"].includes(text) ||
          text.includes("set_config('app.tenant_id'")) return {rows:[]};
      const response = responses[index++] ?? {rows:[]};
      if (response instanceof Error) throw response;
      return response;
    },
    release(){released++;}
  };
  return {pool:{async connect(){return client;}},calls,get released(){return released;}};
}
const repoFor = h => createPostgresMediaQuotaRepository({pool:h.pool,tenantId:tenant});

test("factory validates PostgreSQL pool and trusted tenant id",()=>{
  assert.throws(()=>createPostgresMediaQuotaRepository(),/pool/);
  const h=harness();
  assert.throws(()=>createPostgresMediaQuotaRepository({pool:h.pool,tenantId:"../tenant"}),/Tenant/);
});

test("getSnapshot returns a safe tenant quota summary",async()=>{
  const h=harness([{rows:[quotaRow()]}]);
  const result=await repoFor(h).getSnapshot();
  assert.equal(result.limitBytes,1000);
  assert.equal(result.usedBytes,100);
  assert.equal(result.reservedBytes,50);
  assert.equal(result.availableBytes,850);
  assert.match(h.calls[2].sql,/WHERE tenant_id = \$1/);
  assert.deepEqual(h.calls[2].values,[tenant]);
});

test("getSnapshot fails closed when tenant quota is not provisioned",async()=>{
  const h=harness([{rows:[]}]);
  assert.equal(await repoFor(h).getSnapshot(),null);
});

test("reserve locks the tenant ledger and writes an idempotent reservation",async()=>{
  const h=harness([
    {rows:[quotaRow()]},
    {rows:[]},
    {rows:[{tenant_id:tenant}]},
    {rows:[{reservation_id:"asset-1"}]}
  ]);
  const result=await repoFor(h).reserve({tenantId:tenant,projectId:"project-a",reservationId:"asset-1",bytes:200});
  assert.equal(result.status,"reserved");
  assert.equal(result.idempotent,false);
  assert.match(h.calls[2].sql,/FOR UPDATE/);
  assert.match(h.calls[3].sql,/reservation_id = \$2 FOR UPDATE/);
  assert.match(h.calls[4].sql,/reserved_bytes = reserved_bytes \+ \$2/);
  assert.match(h.calls[5].sql,/INSERT INTO video_studio_media_quota_reservations/);
  assert.equal(h.released,1);
});

test("reserve is idempotent for the same project and byte count",async()=>{
  const h=harness([{rows:[quotaRow()]},{rows:[reservationRow("reserved")]}]);
  const result=await repoFor(h).reserve({tenantId:tenant,projectId:"project-a",reservationId:"asset-1",bytes:200});
  assert.equal(result.idempotent,true);
  assert.equal(h.calls.length,4);
});

test("reserve rejects reused reservation ids with different inputs",async()=>{
  const h=harness([{rows:[quotaRow()]},{rows:[reservationRow("reserved",{bytes:"199"})]}]);
  await assert.rejects(repoFor(h).reserve({tenantId:tenant,projectId:"project-a",reservationId:"asset-1",bytes:200}),
    error=>error.code==="RESERVATION_SCOPE_CONFLICT");
});

test("reserve fails when the tenant has no provisioned quota",async()=>{
  const h=harness([{rows:[]}]);
  await assert.rejects(repoFor(h).reserve({tenantId:tenant,projectId:"project-a",reservationId:"asset-1",bytes:10}),
    error=>error.code==="QUOTA_NOT_CONFIGURED");
});

test("reserve rejects quota overflow before changing balances",async()=>{
  const h=harness([{rows:[quotaRow({limit_bytes:"250",used_bytes:"100",reserved_bytes:"50"})]},{rows:[]}]);
  await assert.rejects(repoFor(h).reserve({tenantId:tenant,projectId:"project-a",reservationId:"asset-1",bytes:101}),
    error=>error.code==="TENANT_QUOTA_EXCEEDED");
  assert.equal(h.calls.some(x=>x.sql.includes("reserved_bytes = reserved_bytes +")),false);
});

test("reserve rejects cross-tenant context before opening a transaction",async()=>{
  const h=harness();
  await assert.rejects(repoFor(h).reserve({tenantId:"tenant-b",projectId:"project-a",reservationId:"asset-1",bytes:10}),
    error=>error.code==="TENANT_CONTEXT_MISMATCH");
  assert.equal(h.calls.length,0);
});

test("commit atomically moves reserved bytes into used bytes",async()=>{
  const h=harness([
    {rows:[quotaRow()]},
    {rows:[reservationRow("reserved")]},
    {rows:[{tenant_id:tenant}]},
    {rows:[{reservation_id:"asset-1"}]}
  ]);
  assert.equal(await repoFor(h).commit({tenantId:tenant,reservationId:"asset-1",bytes:200}),true);
  assert.match(h.calls[4].sql,/reserved_bytes = reserved_bytes - \$2, used_bytes = used_bytes \+ \$2/);
  assert.match(h.calls[5].sql,/status = 'committed'/);
});

test("commit is idempotent after a prior successful commit",async()=>{
  const h=harness([{rows:[quotaRow()]},{rows:[reservationRow("committed")]}]);
  assert.equal(await repoFor(h).commit({tenantId:tenant,reservationId:"asset-1",bytes:200}),true);
  assert.equal(h.calls.length,4);
});

test("commit rejects missing, released and mismatched reservations",async()=>{
  const missing=harness([{rows:[quotaRow()]},{rows:[]}]);
  await assert.rejects(repoFor(missing).commit({tenantId:tenant,reservationId:"asset-1",bytes:200}),
    error=>error.code==="RESERVATION_NOT_FOUND");
  const released=harness([{rows:[quotaRow()]},{rows:[reservationRow("released")]}]);
  await assert.rejects(repoFor(released).commit({tenantId:tenant,reservationId:"asset-1",bytes:200}),
    error=>error.code==="RESERVATION_NOT_ACTIVE");
  const mismatch=harness([{rows:[quotaRow()]},{rows:[reservationRow("reserved",{bytes:"199"})]}]);
  await assert.rejects(repoFor(mismatch).commit({tenantId:tenant,reservationId:"asset-1",bytes:200}),
    error=>error.code==="RESERVATION_SIZE_MISMATCH");
});

test("commit checks the locked balance update before changing reservation state",async()=>{
  const h=harness([{rows:[quotaRow()]},{rows:[reservationRow("reserved")]},{rows:[]}]);
  await assert.rejects(repoFor(h).commit({tenantId:tenant,reservationId:"asset-1",bytes:200}),
    error=>error.code==="QUOTA_LEDGER_UNDERFLOW");
  assert.equal(h.calls.at(-1).sql.trim(),"ROLLBACK");
});

test("release reverses reserved quota and is idempotent",async()=>{
  const h=harness([
    {rows:[quotaRow()]},
    {rows:[reservationRow("reserved")]},
    {rows:[{tenant_id:tenant}]},
    {rows:[{reservation_id:"asset-1"}]}
  ]);
  assert.equal(await repoFor(h).release({tenantId:tenant,reservationId:"asset-1",bytes:200}),true);
  assert.match(h.calls[4].sql,/reserved_bytes = reserved_bytes - \$2/);
  assert.match(h.calls[5].sql,/status = \$3/);
  const again=harness([{rows:[quotaRow()]},{rows:[reservationRow("released")]}]);
  assert.equal(await repoFor(again).release({tenantId:tenant,reservationId:"asset-1",bytes:200}),true);
  assert.equal(again.calls.length,4);
});

test("release of a committed asset decrements used bytes after provider deletion",async()=>{
  const h=harness([
    {rows:[quotaRow()]},
    {rows:[reservationRow("committed")]},
    {rows:[{tenant_id:tenant}]},
    {rows:[{reservation_id:"asset-1"}]}
  ]);
  assert.equal(await repoFor(h).release({tenantId:tenant,reservationId:"asset-1",bytes:200}),true);
  assert.match(h.calls[4].sql,/used_bytes = used_bytes - \$2/);
});

test("release refuses to underflow the quota ledger",async()=>{
  const h=harness([{rows:[quotaRow()]},{rows:[reservationRow("committed")]},{rows:[]}]);
  await assert.rejects(repoFor(h).release({tenantId:tenant,reservationId:"asset-1",bytes:200}),
    error=>error.code==="QUOTA_LEDGER_UNDERFLOW");
  assert.equal(h.calls.at(-1).sql.trim(),"ROLLBACK");
});

test("database failure rolls back and always releases the connection",async()=>{
  const h=harness([new Error("database unavailable")]);
  await assert.rejects(repoFor(h).getSnapshot(),/database unavailable/);
  assert.equal(h.calls.at(-1).sql.trim(),"ROLLBACK");
  assert.equal(h.released,1);
});
