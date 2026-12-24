import test from "node:test";
import assert from "node:assert/strict";
import {generateKeyPairSync} from "node:crypto";
import {buildFeatureBranchName,createGitHubAppWriteClient,REQUIRED_PERMISSIONS} from "../../engine/agent-bridge/github-app-write-client.mjs";

const {privateKey}=generateKeyPairSync("rsa",{modulusLength:2048});
const pem=privateKey.export({type:"pkcs8",format:"pem"});
const repository="TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS";
const permissions={contents:"write",pull_requests:"write",issues:"read",metadata:"read"};
const expiresAt="2030-01-01T00:00:00Z";

function harness(overrides={}) {
  const calls=[];
  const fetchImpl=async(url,options={})=>{
    calls.push({url,options});
    if(url.endsWith("/app/installations/123/access_tokens")) {
      return Response.json({
        token:"short-lived-test-token",expires_at:expiresAt,
        repositories:[{full_name:repository}],
        permissions:overrides.permissions||permissions
      });
    }
    if(url.includes("/branches/") && options.method==="GET") {
      if(overrides.branchLookupStatus) return new Response(JSON.stringify({message:"lookup failed"}),{status:overrides.branchLookupStatus});
      if(overrides.branchExists) return Response.json({name:"feature/t056-build-feature-branch-20261206"});
      return new Response(JSON.stringify({message:"Not Found"}),{status:404});
    }
    if(url.endsWith("/git/ref/heads/main")) return Response.json({object:{sha:"a".repeat(40)}});
    if(url.endsWith("/git/refs")) return Response.json({ref:"refs/heads/feature/test",object:{sha:"b".repeat(40)}});
    if(url.includes("/contents/") && options.method==="GET") {
      if(overrides.contentLookupStatus) return new Response(JSON.stringify({message:"lookup failed"}),{status:overrides.contentLookupStatus});
      if(overrides.existingFile) return Response.json({type:"file",sha:overrides.existingFileSha||"d".repeat(40)});
      return new Response(JSON.stringify({message:"Not Found"}),{status:404});
    }
    if(url.includes("/contents/") && options.method==="PUT") return Response.json({content:{path:"agent-bridge/sample.txt",sha:"c".repeat(40)}});
    if(url.includes("/pulls?")) {
      if(overrides.pullLookupStatus) return new Response(JSON.stringify({message:"lookup failed"}),{status:overrides.pullLookupStatus});
      if(overrides.existingPullRequest) return Response.json([{
        number:998,state:overrides.existingPullRequest.state||"open",
        html_url:"https://github.com/"+repository+"/pull/998",
        head:{ref:overrides.existingPullRequest.head||"feature/test"},
        base:{ref:overrides.existingPullRequest.base||"main"}
      }]);
      return Response.json([]);
    }
    if(url.endsWith("/pulls")) return Response.json({
      number:999,html_url:"https://github.com/"+repository+"/pull/999",state:"open",
      head:{ref:"feature/test"},base:{ref:"main"}
    });
    return new Response(JSON.stringify({message:"unexpected request"}),{status:500});
  };
  const client=createGitHubAppWriteClient({
    appId:"6021380",installationId:"123",privateKey:overrides.privateKeyPem||pem,fetchImpl,
    clock:()=>Date.parse("2026-12-02T00:00:00Z")
  });
  return {client,calls};
}

test("mints one-repository installation token with minimal explicit permissions",async()=>{
  const {client,calls}=harness();
  await client.createFeatureBranch({branch:"feature/test"});
  const tokenCall=calls[0];
  assert.equal(tokenCall.options.method,"POST");
  assert.match(tokenCall.options.headers.authorization,/^Bearer [A-Za-z0-9_.-]+$/);
  const body=JSON.parse(tokenCall.options.body);
  assert.deepEqual(body.repository_names,["DR-DK-SOVEREIGN-AI-OS"]);
  assert.deepEqual(body.permissions,REQUIRED_PERMISSIONS);
  assert.equal(calls.some(call=>call.options.headers?.authorization==="Bearer short-lived-test-token"),true);
});

test("creates feature branch from main only",async()=>{
  const {client,calls}=harness();
  await client.createFeatureBranch({branch:"feature/test"});
  assert.equal(calls.at(-1).url,"https://api.github.com/repos/"+repository+"/git/refs");
  assert.deepEqual(JSON.parse(calls.at(-1).options.body),{
    ref:"refs/heads/feature/test",sha:"a".repeat(40)
  });
  await assert.rejects(client.createFeatureBranch({branch:"main"}),/feature/);
  await assert.rejects(client.createFeatureBranch({branch:"feature/test",base:"release"}),/main/);
});

test("writes only exact allowlisted paths on feature branches",async()=>{
  const {client,calls}=harness();
  await client.writeScopedFile({
    branch:"feature/test",path:"agent-bridge/sample.txt",content:"hello 🌍",
    message:"Add scoped sample",writeScope:["agent-bridge/sample.txt"]
  });
  const put=calls.at(-1);
  assert.equal(put.options.method,"PUT");
  assert.equal(JSON.parse(put.options.body).content,Buffer.from("hello 🌍","utf8").toString("base64"));
  const count=calls.length;
  await assert.rejects(client.writeScopedFile({
    branch:"feature/test",path:"README.md",content:"x",message:"outside scope",
    writeScope:["agent-bridge/sample.txt"]
  }),/write_scope/);
  await assert.rejects(client.writeScopedFile({
    branch:"feature/test",path:".github/workflows/evil.yml",content:"x",message:"blocked",
    writeScope:[".github/workflows/evil.yml"]
  }),/sensitive/);
  await assert.rejects(client.writeScopedFile({
    branch:"main",path:"agent-bridge/sample.txt",content:"x",message:"blocked",
    writeScope:["agent-bridge/sample.txt"]
  }),/feature/);
  assert.equal(calls.length,count);
});

test("composes a validated pull request to main after duplicate lookup",async()=>{
  const {client,calls}=harness();
  const result=await client.createPullRequest({branch:"feature/test",title:"Review scoped change",body:"Evidence"});
  assert.equal(result.number,999);
  assert.equal(result.reused,false);
  assert.equal(calls[1].url.includes("/pulls?state=all"),true);
  assert.equal(calls.at(-1).url,"https://api.github.com/repos/"+repository+"/pulls");
  assert.deepEqual(JSON.parse(calls.at(-1).options.body),{
    title:"Review scoped change",body:"Evidence",head:"feature/test",base:"main",draft:false,maintainer_can_modify:false
  });
  assert.equal(typeof client.mergePullRequest,"undefined");
  assert.equal(typeof client.deleteBranch,"undefined");
});

test("supports a stacked feature-branch base and draft pull request",async()=>{
  const {client,calls}=harness();
  await client.createPullRequest({
    branch:"feature/t058-pr-composer",base:"feature/t057-scoped-file-writer",
    title:"Add PR composer",body:"Review this stacked change",draft:true
  });
  assert.deepEqual(JSON.parse(calls.at(-1).options.body),{
    title:"Add PR composer",body:"Review this stacked change",
    head:"feature/t058-pr-composer",base:"feature/t057-scoped-file-writer",
    draft:true,maintainer_can_modify:false
  });
});

test("reuses an existing open pull request instead of creating a duplicate",async()=>{
  const {client,calls}=harness({existingPullRequest:{state:"open"}});
  const result=await client.createPullRequest({branch:"feature/test",title:"Duplicate",body:"Do not create"});
  assert.equal(result.number,998);
  assert.equal(result.reused,true);
  assert.equal(calls.some(call=>call.options.method==="POST"&&call.url.endsWith("/pulls")),false);
});

test("fails closed when pull request duplicate lookup is unavailable",async()=>{
  const {client,calls}=harness({pullLookupStatus:503});
  await assert.rejects(client.createPullRequest({branch:"feature/test",title:"Create PR",body:"Evidence"}),/status 503/);
  assert.equal(calls.some(call=>call.options.method==="POST"&&call.url.endsWith("/pulls")),false);
});

test("refuses duplicate creation when a matching pull request is already closed",async()=>{
  const {client,calls}=harness({existingPullRequest:{state:"closed"}});
  await assert.rejects(client.createPullRequest({branch:"feature/test",title:"Reopen PR",body:"Evidence"}),/closed pull request already exists/);
  assert.equal(calls.some(call=>call.options.method==="POST"&&call.url.endsWith("/pulls")),false);
});

test("validates pull request refs, title, body and draft type before network creation",async()=>{
  const {client,calls}=harness();
  const valid={branch:"feature/test",title:"Valid title",body:"Valid body"};
  await assert.rejects(client.createPullRequest({...valid,branch:"main"}),/feature/);
  await assert.rejects(client.createPullRequest({...valid,base:"../main"}),/base/);
  await assert.rejects(client.createPullRequest({...valid,base:"feature/test"}),/must differ/);
  await assert.rejects(client.createPullRequest({...valid,title:"\u0000bad"}),/title/);
  await assert.rejects(client.createPullRequest({...valid,body:""}),/body/);
  await assert.rejects(client.createPullRequest({...valid,draft:"yes"}),/draft/);
  assert.equal(calls.length,0);
});


test("fails closed when the GitHub App installation lacks requested permissions",async()=>{
  const {client,calls}=harness({permissions:{contents:"write",issues:"read",metadata:"read"}});
  await assert.rejects(client.createFeatureBranch({branch:"feature/test"}),/pull_requests permission/);
  assert.equal(calls.length,1);
});

test("imports the RSA PKCS1 PEM format generated by GitHub App settings",async()=>{
  const {privateKey:pkcs1Key}=generateKeyPairSync("rsa",{modulusLength:2048});
  const pkcs1Pem=pkcs1Key.export({type:"pkcs1",format:"pem"});
  const {client,calls}=harness({privateKeyPem:pkcs1Pem});
  await client.createFeatureBranch({branch:"feature/pkcs1-test"});
  assert.equal(calls[0].url,"https://api.github.com/app/installations/123/access_tokens");
  assert.match(calls[0].options.headers.authorization,/^Bearer /);
});


test("builds deterministic safe trigger branch names", () => {
  assert.equal(buildFeatureBranchName({
    triggerId:56,summary:"Build Feature Branch",date:"2026-12-06"
  }),"feature/t056-build-feature-branch-20261206");
  assert.equal(buildFeatureBranchName({
    triggerId:7,summary:"Crème brûlée & café",date:"2026-12-06"
  }),"feature/t007-creme-brulee-cafe-20261206");
  assert.equal(buildFeatureBranchName({
    triggerId:56,summary:"বাংলা আইডিয়া",date:"2026-12-06"
  }),"feature/t056-task-20261206");
});

test("rejects invalid trigger IDs, summaries and calendar dates", () => {
  assert.throws(() => buildFeatureBranchName({triggerId:0,summary:"Build branch",date:"2026-12-06"}),/triggerId/);
  assert.throws(() => buildFeatureBranchName({triggerId:101,summary:"Build branch",date:"2026-12-06"}),/triggerId/);
  assert.throws(() => buildFeatureBranchName({triggerId:56,summary:"  ",date:"2026-12-06"}),/summary/);
  assert.throws(() => buildFeatureBranchName({triggerId:56,summary:"Build branch",date:"2026-02-30"}),/real calendar date/);
  assert.throws(() => buildFeatureBranchName({triggerId:56,summary:"Build branch",date:"06-12-2026"}),/YYYY-MM-DD/);
});

test("creates a deterministic feature branch from main after a collision check", async () => {
  const {client,calls}=harness();
  const result=await client.createFeatureBranchFromRequest({
    triggerId:56,summary:"Build Feature Branch",date:"2026-12-06"
  });
  assert.deepEqual(result,{
    branch:"feature/t056-build-feature-branch-20261206",
    base:"main",
    base_sha:"a".repeat(40),
    created:true,
    commit_sha:"b".repeat(40)
  });
  assert.equal(calls.some(call=>call.url.includes("/branches/") && call.options.method==="GET"),true);
  assert.deepEqual(JSON.parse(calls.at(-1).options.body),{
    ref:"refs/heads/feature/t056-build-feature-branch-20261206",
    sha:"a".repeat(40)
  });
});

test("does not overwrite an existing feature branch", async () => {
  const {client,calls}=harness({branchExists:true});
  await assert.rejects(client.createFeatureBranchFromRequest({
    triggerId:56,summary:"Build Feature Branch",date:"2026-12-06"
  }),/already exists/);
  assert.equal(calls.some(call=>call.url.endsWith("/git/refs") && call.options.method==="POST"),false);
});

test("fails closed when branch existence cannot be verified", async () => {
  const {client,calls}=harness({branchLookupStatus:500});
  await assert.rejects(client.createFeatureBranchFromRequest({
    triggerId:56,summary:"Build Feature Branch",date:"2026-12-06"
  }),/existence check failed/);
  assert.equal(calls.some(call=>call.url.endsWith("/git/refs") && call.options.method==="POST"),false);
});

test("readScopedFile requires exact read scope and decodes UTF-8 content", async () => {
  const calls=[];
  const fetchImpl=async (url,options={})=>{
    calls.push({url,options});
    if(String(url).includes("/access_tokens")) return new Response(JSON.stringify({
      token:"installation-token",expires_at:"2026-12-02T01:00:00Z",
      repositories:[{full_name:"TRTT-VOYAGE/DR-DK-SOVEREIGN-AI-OS"}],
      permissions:{contents:"write",pull_requests:"write",issues:"read",metadata:"read"}
    }),{status:201,headers:{"content-type":"application/json"}});
    return new Response(JSON.stringify({type:"file",encoding:"base64",content:btoa("hello"),sha:"a".repeat(40)}),{status:200,headers:{"content-type":"application/json"}});
  };
  const client=createGitHubAppWriteClient({appId:"6021380",installationId:"188165628",privateKey:pem,fetchImpl,clock:()=>Date.parse("2026-12-02T00:00:00Z")});
  const result=await client.readScopedFile({path:"README.md",readScope:["README.md"],ref:"main"});
  assert.equal(result.content,"hello");
  assert.equal(result.sha,"a".repeat(40));
  await assert.rejects(()=>client.readScopedFile({path:"docs/private.md",readScope:["README.md"],ref:"main"}),/outside the task write_scope/);
});


test("creates a new scoped file only after a confirmed 404 lookup", async () => {
  const {client,calls}=harness();
  await client.writeScopedFile({
    branch:"feature/t057-test",path:"docs/new-note.md",content:"hello",
    message:"Add scoped note",writeScope:["docs/new-note.md"]
  });
  const lookup=calls.find(call=>call.url.includes("/contents/docs/new-note.md?ref="));
  const put=calls.at(-1);
  assert.equal(lookup.options.method,"GET");
  assert.equal(put.options.method,"PUT");
  assert.equal(Object.hasOwn(JSON.parse(put.options.body),"sha"),false);
});

test("refuses to overwrite an existing file without its exact expected blob SHA", async () => {
  const {client,calls}=harness({existingFile:true});
  await assert.rejects(client.writeScopedFile({
    branch:"feature/t057-test",path:"docs/existing.md",content:"replacement",
    message:"Replace note",writeScope:["docs/existing.md"]
  }),/expectedSha; overwrite refused/);
  assert.equal(calls.some(call=>call.options.method==="PUT"),false);
});

test("updates an existing file only when expectedSha matches the live blob SHA", async () => {
  const sha="d".repeat(40);
  const {client,calls}=harness({existingFile:true,existingFileSha:sha});
  await client.writeScopedFile({
    branch:"feature/t057-test",path:"docs/existing.md",content:"replacement",
    message:"Replace note",writeScope:["docs/existing.md"],expectedSha:sha
  });
  const put=calls.at(-1);
  assert.equal(put.options.method,"PUT");
  assert.equal(JSON.parse(put.options.body).sha,sha);
});

test("refuses stale expectedSha and never sends a PUT", async () => {
  const {client,calls}=harness({existingFile:true,existingFileSha:"d".repeat(40)});
  await assert.rejects(client.writeScopedFile({
    branch:"feature/t057-test",path:"docs/existing.md",content:"replacement",
    message:"Replace note",writeScope:["docs/existing.md"],expectedSha:"e".repeat(40)
  }),/does not match expectedSha/);
  assert.equal(calls.some(call=>call.options.method==="PUT"),false);
});

test("fails closed when the target-file lookup is unavailable", async () => {
  const {client,calls}=harness({contentLookupStatus:503});
  await assert.rejects(client.writeScopedFile({
    branch:"feature/t057-test",path:"docs/new-note.md",content:"hello",
    message:"Add scoped note",writeScope:["docs/new-note.md"]
  }),/status 503/);
  assert.equal(calls.some(call=>call.options.method==="PUT"),false);
});

test("rejects traversal, control characters and credential-like file paths", async () => {
  const {client,calls}=harness();
  for (const path of [
    "../README.md","docs/../../README.md","docs\\\\secret.md",
    "docs/\\u0000bad.md",".git/config",".ssh/id_ed25519",
    "certs/private.pem","settings/auth.json",".npmrc"
  ]) {
    await assert.rejects(client.writeScopedFile({
      branch:"feature/t057-test",path,content:"x",message:"Reject unsafe path",
      writeScope:[path]
    }));
  }
  assert.equal(calls.length,0);
});

test("enforces the one-megabyte UTF-8 byte limit rather than JavaScript character count", async () => {
  const {client,calls}=harness();
  await assert.rejects(client.writeScopedFile({
    branch:"feature/t057-test",path:"docs/large.md",content:"💎".repeat(250001),
    message:"Reject oversized file",writeScope:["docs/large.md"]
  }),/UTF-8 encoded/);
  assert.equal(calls.length,0);
});
