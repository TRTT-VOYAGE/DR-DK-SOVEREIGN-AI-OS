import assert from "node:assert/strict";
import {mkdtemp, mkdir, readFile, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {createFileEventStore} from "../../engine/agent-bridge/file-event-store.mjs";

const EVENT = /^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$/;

export async function runAudit({writeReceipt = true} = {}) {
  const root = await mkdtemp(join(tmpdir(), "drdk-dk007-"));
  const scenarios = {};
  try {
    let tick = 0;
    const clock = () => new Date(Date.UTC(2026, 11, 3, 0, 0, tick++)).toISOString();
    const journal = join(root, "concurrent-events.jsonl");
    const store = createFileEventStore({filePath: journal, lockTimeoutMs: 5000, retryDelayMs: 2, clock});
    const eventId = "evt-dk007-concurrent-001";
    assert.match(eventId, EVENT);
    const claims = await Promise.all(Array.from({length: 12}, () => store.claim(eventId)));
    assert.equal(claims.filter(value => value === "claimed").length, 1);
    assert.equal(claims.filter(value => value === "in_progress").length, 11);
    const concurrentRecords = (await readFile(journal, "utf8")).trim().split("\n").map(line => JSON.parse(line));
    assert.equal(concurrentRecords.length, 1);
    scenarios.concurrent_duplicate_delivery = {passed:true, deliveries:12, accepted_claims:1, suppressed_duplicates:11};

    const terminalId = "evt-dk007-terminal-002";
    assert.equal(await store.claim(terminalId), "claimed");
    assert.equal(await store.complete(terminalId, {result_status:"audit_complete"}), "completed");
    assert.equal(await store.claim(terminalId), "completed");
    const terminalRecords = (await readFile(journal, "utf8")).trim().split("\n").map(line => JSON.parse(line)).filter(row => row.event_id === terminalId);
    assert.deepEqual(terminalRecords.map(row => row.status), ["claimed","completed"]);
    scenarios.completed_event_is_terminal = {passed:true, duplicate_claim:"completed", attempts:1};

    const retryId = "evt-dk007-retry-003";
    assert.equal(await store.claim(retryId), "claimed");
    assert.equal(await store.fail(retryId, "synthetic_retryable_failure"), "failed");
    assert.equal(await store.claim(retryId), "claimed");
    assert.equal(await store.complete(retryId, {result_status:"retry_complete"}), "completed");
    const retryRecords = (await readFile(journal, "utf8")).trim().split("\n").map(line => JSON.parse(line)).filter(row => row.event_id === retryId);
    assert.deepEqual(retryRecords.map(row => [row.status,row.attempt]), [["claimed",1],["failed",1],["claimed",2],["completed",2]]);
    scenarios.retry_after_failure = {passed:true, attempt_sequence:[1,2]};

    const stalePath = join(root, "stale-lock.jsonl");
    await mkdir(stalePath + ".lock");
    const staleStore = createFileEventStore({filePath:stalePath,lockTimeoutMs:0,retryDelayMs:1,clock});
    assert.equal(await staleStore.claim("evt-dk007-stale-004"), "busy");
    scenarios.stale_lock_fails_closed = {passed:true, result:"busy", lock_stolen:false};

    const malformedPath = join(root, "malformed.jsonl");
    await writeFile(malformedPath, "{not-json}\n", "utf8");
    const malformedStore = createFileEventStore({filePath:malformedPath,clock});
    await assert.rejects(malformedStore.claim("evt-dk007-malformed-005"), /invalid JSON/);
    scenarios.malformed_journal_fails_closed = {passed:true};

    await assert.rejects(store.claim("bad"), /invalid event ID/);
    scenarios.invalid_event_id_rejected = {passed:true};

    const receipt = {
      schema_version:"1.0",
      program:"DR-DK 100 Trigger OS-AI Build",
      repository:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS",
      trigger_id:7,
      trigger_key:"event-idempotency-audit",
      execution_status:"completed",
      execution_mode:"deterministic_ci",
      model_runtime_invoked:false,
      production_ingress_contacted:false,
      production_d1_contacted:false,
      production_runtime_contacted:false,
      production_executor_contacted:false,
      scenarios,
      d1_contract_suite:"tests/test_kings_trigger_d1_event_store.mjs (isolated FakeD1)",
      dispatch_contract_suite:"tests/test_kings_trigger_event_dispatch.mjs (stubbed fetch)",
      limitations:[
        "No deployed Cloudflare Worker, production D1 database, runtime, executor or GitHub App was contacted.",
        "The file event journal is a single-host fallback and is not evidence of distributed multi-host locking.",
        "The receipt records deterministic CI evidence only; it does not prove production deployment readiness."
      ],
      source:{sha:process.env.GITHUB_SHA || "",ref:process.env.GITHUB_REF_NAME || "",event_name:process.env.GITHUB_EVENT_NAME || ""},
      workflow:{run_id:String(process.env.GITHUB_RUN_ID || ""),run_number:Number(process.env.GITHUB_RUN_NUMBER || 0)},
      completed_at:clock()
    };
    if (writeReceipt) {
      const output=resolve("artifacts/dk-trigger-007-event-idempotency-receipt.json");
      await mkdir(join(output,".."),{recursive:true});
      await writeFile(output,JSON.stringify(receipt,null,2)+"\n","utf8");
    }
    return receipt;
  } finally {
    await rm(root,{recursive:true,force:true});
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  runAudit().then(receipt => process.stdout.write(JSON.stringify(receipt,null,2)+"\n"))
    .catch(error => { process.stderr.write("DK-007 audit failed closed: "+error.message+"\n"); process.exitCode=1; });
}
