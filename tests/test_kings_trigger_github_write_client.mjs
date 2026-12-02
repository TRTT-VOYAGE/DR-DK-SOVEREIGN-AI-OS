import test from "node:test";
import assert from "node:assert/strict";
import {generateKeyPairSync} from "node:crypto";
import {createGitHubAppWriteClient,REQUIRED_PERMISSIONS} from "../agent-bridge/github-app-write-client.mjs";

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
    if(url.endsWith("/git/ref/heads/main")) return Response.json({object:{sha:"a".repeat(40)}});
    if(url.endsWith("/git/refs")) return Response.json({ref:"refs/heads/feature/test",object:{sha:"b".repeat(40)}});
    if(url.includes("/contents/") && options.method==="GET") {
      return new Response(JSON.stringify({message:"Not Found"}),{status:404});
    }
    if(url.includes("/contents/") && options.method==="PUT") return Response.json({content:{path:"agent-bridge/sample.txt",sha:"c".repeat(40)}});
    if(url.endsWith("/pulls")) return Response.json({number:999,html_url:"https://github.com/"+repository+"/pull/999",head:{ref:"feature/test"},base:{ref:"main"}});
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

test("creates pull request from feature branch to main without merge capability",async()=>{
  const {client,calls}=harness();
  const result=await client.createPullRequest({branch:"feature/test",title:"Review scoped change",body:"Evidence"});
  assert.equal(result.number,999);
  assert.equal(calls.at(-1).url,"https://api.github.com/repos/"+repository+"/pulls");
  assert.deepEqual(JSON.parse(calls.at(-1).options.body),{
    title:"Review scoped change",body:"Evidence",head:"feature/test",base:"main",maintainer_can_modify:false
  });
  assert.equal(typeof client.mergePullRequest,"undefined");
  assert.equal(typeof client.deleteBranch,"undefined");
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
  const client=createGitHubAppWriteClient({appId:"6021380",installationId:"188165628",privateKey:PRIVATE_KEY,fetchImpl,clock:()=>Date.parse("2026-12-02T00:00:00Z")});
  const result=await client.readScopedFile({path:"README.md",readScope:["README.md"],ref:"main"});
  assert.equal(result.content,"hello");
  assert.equal(result.sha,"a".repeat(40));
  await assert.rejects(()=>client.readScopedFile({path:"docs/private.md",readScope:["README.md"],ref:"main"}),/outside the task write_scope/);
});
