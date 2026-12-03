import test from "node:test";
import assert from "node:assert/strict";
import {buildInventoryReport, fetchOwnerRepositories, renderStepSummary} from "../scripts/repository_inventory.mjs";

test("repository pagination reads every page and stops on a short page", async () => {
  const urls = [];
  const first = Array.from({length:100}, (_, index) => ({full_name:`TRTT-VOYAGE/repo-${index}`}));
  const second = [{full_name:"TRTT-VOYAGE/final-repo"}];
  const rows = await fetchOwnerRepositories({
    owner:"TRTT-VOYAGE",
    token:"ghp_test_token_123456789",
    fetchImpl:async url => {
      urls.push(url);
      const page = new URL(url).searchParams.get("page");
      return {ok:true, json:async()=>page === "1" ? first : second};
    }
  });
  assert.equal(rows.length,101);
  assert.equal(urls.length,2);
  assert.match(urls[0],/per_page=100&page=1/);
  assert.match(urls[1],/per_page=100&page=2/);
});

test("inventory classifies fork metadata conservatively and counts license gaps", () => {
  const report = buildInventoryReport([
    {name:"owned",full_name:"TRTT-VOYAGE/owned",fork:false,default_branch:"main",license:null},
    {name:"forked",full_name:"TRTT-VOYAGE/forked",fork:true,parent:{full_name:"upstream/project"},default_branch:"main",license:{spdx_id:"MIT"}},
    {name:"unknown",full_name:"TRTT-VOYAGE/unknown",default_branch:"main"}
  ],"TRTT-VOYAGE","2026-12-03T00:00:00.000Z");
  assert.deepEqual(report.counts,{
    total_returned:3,public:3,private:0,forks:1,first_party_candidates:1,
    unknown_fork_status:1,archived:0,license_metadata_missing:2
  });
  assert.equal(report.repositories[0].classification,"FORK");
  assert.equal(report.repositories[1].classification,"FIRST_PARTY_CANDIDATE");
  assert.equal(report.repositories[2].classification,"UNKNOWN");
  assert.equal(report.repositories[1].authorship_verified,false);
  assert.match(renderStepSummary(report),/fork=false identifies a first-party candidate/);
});

test("inventory refuses out-of-scope rows and malformed pagination", async () => {
  assert.throws(()=>buildInventoryReport([{full_name:"other/repo"}],"TRTT-VOYAGE"),/outside the requested owner scope/);
  await assert.rejects(fetchOwnerRepositories({
    owner:"TRTT-VOYAGE",token:"ghp_test_token_123456789",fetchImpl:async()=>({ok:true,json:async()=>({not:"an array"})})
  }),/was not an array/);
  await assert.rejects(fetchOwnerRepositories({
    owner:"TRTT-VOYAGE",token:"ghp_test_token_123456789",fetchImpl:async()=>({ok:false,status:403,json:async()=>({})})
  }),/returned 403/);
});
