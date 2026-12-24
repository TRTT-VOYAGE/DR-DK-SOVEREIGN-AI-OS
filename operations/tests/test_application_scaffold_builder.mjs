import test from "node:test";
import assert from "node:assert/strict";
import { buildApplicationScaffold } from "../../engine/agent-bridge/application-scaffold-builder.mjs";

const specification = {
  productName: "Team Workspace",
  problemStatement: "Small teams need a simple workspace to coordinate tasks and shared project records.",
  version: "0.1.0",
  functionalRequirements: [
    { id: "FR1", statement: "The application shall expose a minimal health endpoint.", priority: "MUST" },
    { id: "FR2", statement: "The application shall document its supplied architecture inputs.", priority: "SHOULD" }
  ]
};
const architecture = {
  architectureStyle: "modular-monolith",
  components: [
    { id: "WEB", name: "Web Client", kind: "frontend" },
    { id: "API", name: "Application API", kind: "api" }
  ],
  securityControls: [{ id: "SEC1", control: "Require authenticated access for protected operations." }],
  deploymentUnits: [{ id: "DEP1", name: "Application runtime" }]
};
const valid = { specification, architecture, profile: "node-api", packageManager: "npm", licenseId: "UNLICENSED", slug: "team-workspace" };

test("builds an in-memory Node API scaffold with tests and CI", () => {
  const result = buildApplicationScaffold(valid);
  assert.equal(result.status, "PASS");
  assert.equal(result.filesystemWritten, false);
  assert.equal(result.repositoryModified, false);
  assert.equal(result.featureImplementationStatus, "SCAFFOLD_ONLY");
  assert.ok(result.files.some(x => x.path === "src/app.mjs"));
  assert.ok(result.files.some(x => x.path === ".github/workflows/ci.yml"));
  assert.ok(result.files.some(x => x.path === "tests/app.test.mjs"));
  assert.ok(result.totalBytes > 0);
});

test("builds Worker API and static web profiles", () => {
  const worker = buildApplicationScaffold({ ...valid, profile: "worker-api" });
  assert.equal(worker.status, "PASS");
  assert.match(worker.files.find(x => x.path === "src/app.mjs").content, /export default \{ fetch: handleRequest \}/);
  const web = buildApplicationScaffold({ ...valid, profile: "static-web" });
  assert.equal(web.status, "PASS");
  assert.ok(web.files.some(x => x.path === "index.html"));
  assert.ok(web.files.some(x => x.path === "src/styles.css"));
  assert.equal(new Set(web.files.map(x => x.path)).size, web.files.length);
});

test("rejects malformed or incomplete product specifications", () => {
  assert.equal(buildApplicationScaffold({ ...valid, specification: null }).status, "NOT TESTED");
  assert.equal(buildApplicationScaffold({ ...valid, specification: { ...specification, functionalRequirements: [] } }).status, "NOT TESTED");
  assert.equal(buildApplicationScaffold({ ...valid, specification: { ...specification, version: "latest" } }).status, "NOT TESTED");
});

test("rejects architecture inputs missing security and deployment declarations", () => {
  assert.equal(buildApplicationScaffold({ ...valid, architecture: { ...architecture, securityControls: [] } }).status, "NOT TESTED");
  assert.equal(buildApplicationScaffold({ ...valid, architecture: { ...architecture, deploymentUnits: [] } }).status, "NOT TESTED");
  assert.equal(buildApplicationScaffold({ ...valid, architecture: { ...architecture, components: [] } }).status, "NOT TESTED");
});

test("rejects unsafe package slugs, unsupported profiles and package managers", () => {
  assert.equal(buildApplicationScaffold({ ...valid, slug: "../bad" }).status, "NOT TESTED");
  assert.equal(buildApplicationScaffold({ ...valid, profile: "kubernetes" }).status, "NOT TESTED");
  assert.equal(buildApplicationScaffold({ ...valid, packageManager: "pnpm" }).status, "NOT TESTED");
});

test("escapes product names before embedding them in static HTML", () => {
  const web = buildApplicationScaffold({ ...valid, profile: "static-web", specification: { ...specification, productName: "<script>alert(1)</script>" } });
  assert.equal(web.status, "PASS");
  const html = web.files.find(x => x.path === "index.html").content;
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /&lt;script&gt;/);
});

test("keeps all generated files in memory and grants no operational authority", () => {
  const result = buildApplicationScaffold(valid);
  assert.equal(result.filesystemWritten, false);
  assert.equal(result.repositoryModified, false);
  assert.deepEqual(result.dependenciesAdded, []);
  assert.equal(result.securityApproved, false);
  assert.equal(result.deploymentAuthorized, false);
});

test("emits real newline-delimited text files for every scaffold profile", () => {
  for (const profile of ["node-api", "worker-api", "static-web"]) {
    const result = buildApplicationScaffold({ ...valid, profile });
    assert.equal(result.status, "PASS");
    const gitignore = result.files.find(x => x.path === ".gitignore").content;
    const architectureDoc = result.files.find(x => x.path === "docs/ARCHITECTURE.md").content;
    assert.ok(gitignore.includes("\n"));
    assert.equal(gitignore.includes("\\n"), false);
    assert.ok(architectureDoc.includes("\n\n## Components"));
    assert.equal(architectureDoc.includes("\\n"), false);
    if (profile === "static-web") {
      const css = result.files.find(x => x.path === "src/styles.css").content;
      const app = result.files.find(x => x.path === "src/app.mjs").content;
      assert.ok(css.includes("\n"));
      assert.ok(app.includes("\n"));
      assert.equal(css.includes("\\n"), false);
      assert.equal(app.includes("\\n"), false);
    }
  }
});
