import test from "node:test";
import assert from "node:assert/strict";
import {runAudit} from "../scripts/dk_event_idempotency_audit.mjs";

test("DK-007 audits event idempotency and fails closed on unsafe journal state", async () => {
  const receipt=await runAudit({writeReceipt:false});
  assert.equal(receipt.trigger_id,7);
  assert.equal(receipt.execution_status,"completed");
  assert.equal(receipt.model_runtime_invoked,false);
  assert.equal(receipt.production_d1_contacted,false);
  assert.equal(Object.values(receipt.scenarios).every(item=>item.passed===true),true);
  assert.equal(receipt.scenarios.concurrent_duplicate_delivery.accepted_claims,1);
  assert.equal(receipt.scenarios.concurrent_duplicate_delivery.suppressed_duplicates,11);
  assert.deepEqual(receipt.scenarios.retry_after_failure.attempt_sequence,[1,2]);
});
