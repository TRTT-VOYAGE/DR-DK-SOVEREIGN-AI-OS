const PROFILES = new Set(["node-api", "worker-api", "static-web"]);
const PACKAGE_MANAGERS = new Set(["npm"]);
const ID = /^[A-Z][A-Z0-9_-]{1,19}$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function fail(message) {
  return { status: "NOT TESTED", files: [], reasons: [message], filesystemWritten: false, repositoryModified: false, deploymentAuthorized: false };
}
function field(value, name, min, max) {
  if (typeof value !== "string") return { error: name + " must be a string" };
  const clean = value.trim().replace(/\s+/g, " ");
  if (clean.length < min || clean.length > max) return { error: name + " must contain " + min + " to " + max + " characters" };
  return { value: clean };
}
function records(value, name, min, max, validator) {
  if (!Array.isArray(value) || value.length < min || value.length > max) return { error: name + " must contain " + min + " to " + max + " records" };
  const out = [];
  const ids = new Set();
  for (let i = 0; i < value.length; i += 1) {
    const item = value[i];
    if (!item || typeof item !== "object" || Array.isArray(item)) return { error: name + "[" + i + "] must be an object" };
    const result = validator(item, name + "[" + i + "]");
    if (result.error) return result;
    if (result.value.id) {
      if (ids.has(result.value.id)) return { error: name + " contains duplicate IDs" };
      ids.add(result.value.id);
    }
    out.push(result.value);
  }
  return { value: out };
}
function validateSpec(spec) {
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) return { error: "specification must be an object" };
  const name = field(spec.productName, "specification.productName", 3, 120); if (name.error) return name;
  const problem = field(spec.problemStatement, "specification.problemStatement", 10, 1500); if (problem.error) return problem;
  const version = field(spec.version, "specification.version", 1, 30); if (version.error || !/^\d+\.\d+(\.\d+)?$/.test(version.value)) return { error: "specification.version must be numeric semantic version form" };
  const requirements = records(spec.functionalRequirements, "specification.functionalRequirements", 1, 40, (item, path) => {
    if (typeof item.id !== "string" || !ID.test(item.id)) return { error: path + ".id is invalid" };
    const statement = field(item.statement, path + ".statement", 10, 500); if (statement.error) return statement;
    if (!["MUST", "SHOULD", "COULD"].includes(item.priority)) return { error: path + ".priority is invalid" };
    return { value: { id: item.id, statement: statement.value, priority: item.priority } };
  });
  if (requirements.error) return requirements;
  return { value: { productName: name.value, problemStatement: problem.value, version: version.value, functionalRequirements: requirements.value } };
}
function validateArchitecture(architecture) {
  if (!architecture || typeof architecture !== "object" || Array.isArray(architecture)) return { error: "architecture must be an object" };
  const style = field(architecture.architectureStyle, "architecture.architectureStyle", 2, 80); if (style.error) return style;
  if (!Array.isArray(architecture.components) || architecture.components.length < 1 || architecture.components.length > 30) return { error: "architecture.components must contain 1 to 30 components" };
  const ids = new Set();
  const components = [];
  for (const [i, component] of architecture.components.entries()) {
    if (!component || typeof component !== "object" || typeof component.id !== "string" || !ID.test(component.id) || ids.has(component.id)) return { error: "architecture.components[" + i + "] has invalid or duplicate ID" };
    ids.add(component.id);
    const name = field(component.name, "architecture component name", 2, 100); if (name.error) return name;
    const kind = field(component.kind, "architecture component kind", 2, 80); if (kind.error) return kind;
    components.push({ id: component.id, name: name.value, kind: kind.value });
  }
  const controls = records(architecture.securityControls, "architecture.securityControls", 1, 30, (item, path) => {
    if (typeof item.id !== "string" || !ID.test(item.id)) return { error: path + ".id is invalid" };
    const control = field(item.control, path + ".control", 5, 300); if (control.error) return control;
    return { value: { id: item.id, control: control.value } };
  });
  if (controls.error) return controls;
  const deployments = records(architecture.deploymentUnits, "architecture.deploymentUnits", 1, 20, (item, path) => {
    if (typeof item.id !== "string" || !ID.test(item.id)) return { error: path + ".id is invalid" };
    const name = field(item.name, path + ".name", 2, 100); if (name.error) return name;
    return { value: { id: item.id, name: name.value } };
  });
  if (deployments.error) return deployments;
  return { value: { architectureStyle: style.value, components, securityControls: controls.value, deploymentUnits: deployments.value } };
}
function markdownEscape(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/[\\`*_{}\[\]<>|]/g, "\\$&").replace(/\n/g, " ");
}
function packageJson(name, version, license) {
  return JSON.stringify({ name, version, private: true, license, type: "module", scripts: { test: "node --test", check: "node --check src/app.mjs" }, engines: { node: ">=20" } }, null, 2) + "\n";
}
function nodeApp(profile) {
  if (profile === "worker-api") return `export async function handleRequest(request) {
  const url = new URL(request.url);
  if (url.pathname === "/healthz") {
    return new Response(JSON.stringify({ status: "ok" }), {
      status: 200,
      headers: { "content-type": "application/json; charset=utf-8" }
    });
  }
  return new Response("Not Found", { status: 404 });
}

export default { fetch: handleRequest };
`;
  if (profile === "node-api") return `export function healthPayload() {
  return { status: "ok" };
}

export function handleRequest(request) {
  const url = new URL(request.url);
  if (url.pathname === "/healthz") {
    return new Response(JSON.stringify(healthPayload()), {
      status: 200,
      headers: { "content-type": "application/json; charset=utf-8" }
    });
  }
  return new Response("Not Found", { status: 404 });
}
`;
  return `export function getApplicationTitle(name) {
  return String(name || "Application").trim();
}
`;
}
function appTest(profile) {
  if (profile === "worker-api") return `import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/app.mjs";

test("worker health endpoint returns a minimal health response", async () => {
  const response = await worker.fetch(new Request("https://local.test/healthz"));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});

test("worker returns 404 for unknown paths", async () => {
  const response = await worker.fetch(new Request("https://local.test/missing"));
  assert.equal(response.status, 404);
});
`;
  if (profile === "node-api") return `import test from "node:test";
import assert from "node:assert/strict";
import { handleRequest, healthPayload } from "../src/app.mjs";

test("health payload is stable and contains no sensitive information", () => {
  assert.deepEqual(healthPayload(), { status: "ok" });
});

test("health endpoint returns JSON and unknown paths return 404", () => {
  const ok = handleRequest(new Request("https://local.test/healthz"));
  assert.equal(ok.status, 200);
  assert.deepEqual(JSON.parse(""), {});
});
`.replace('  assert.deepEqual(JSON.parse(""), {});','  assert.equal(ok.headers.get("content-type"), "application/json; charset=utf-8");\n  const missing = handleRequest(new Request("https://local.test/missing"));\n  assert.equal(missing.status, 404);');
  return `import test from "node:test";
import assert from "node:assert/strict";
import { getApplicationTitle } from "../src/app.mjs";

test("application title returns the supplied title", () => {
  assert.equal(getApplicationTitle("Example App"), "Example App");
});

test("application title uses a safe default", () => {
  assert.equal(getApplicationTitle(""), "Application");
});
`;
}
function htmlEscape(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function html(name) {
  const safeName = htmlEscape(name);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Application scaffold">
  <title>${safeName}</title>
  <link rel="stylesheet" href="/src/styles.css">
</head>
<body>
  <main>
    <h1>${safeName}</h1>
    <p id="status">Application scaffold ready.</p>
  </main>
  <script type="module" src="/src/app.mjs"></script>
</body>
</html>
`;
}
function readme(spec, profile, license, architecture) {
  return `# ${markdownEscape(spec.productName)}

${markdownEscape(spec.problemStatement)}

## Scaffold profile

- Profile: ${profile}
- Version: ${spec.version}
- License metadata: ${markdownEscape(license)}
- Architecture style: ${markdownEscape(architecture.architectureStyle)}

## Development

- Install: `npm install`
- Test: `npm test`
- Syntax check: `npm run check`

## Functional requirements supplied

${spec.functionalRequirements.map(x => "- **" + x.id + " (" + x.priority + "):** " + markdownEscape(x.statement)).join("\n")}

## Architecture inputs

${architecture.components.map(x => "- **" + x.id + " — " + markdownEscape(x.name) + ":** " + markdownEscape(x.kind)).join("\n")}

## Scope boundary

This repository scaffold contains health/status plumbing and documentation only. Product functionality remains to be implemented against approved requirements. Security controls and deployment units are recorded as design inputs, not verified or provisioned by this scaffold generator.
`;
}
function ciWorkflow() {
  return `name: Scaffold CI

on:
  push:
    branches: ["main", "feature/**"]
  pull_request:

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - run: npm test
      - run: npm run check
`;
}
function buildFiles(spec, architecture, profile, license, slug) {
  const files = [
    { path: "README.md", content: readme(spec, profile, license, architecture) },
    { path: "package.json", content: packageJson(slug, spec.version, license) },
    { path: ".gitignore", content: "node_modules/\\n.env\\n.env.*\\n!.env.example\\ndist/\\ncoverage/\\n" },
    { path: "docs/ARCHITECTURE.md", content: "# Architecture Inputs\\n\\nStyle: " + markdownEscape(architecture.architectureStyle) + "\\n\\n## Components\\n\\n" + architecture.components.map(x => "- **" + x.id + " — " + markdownEscape(x.name) + ":** " + markdownEscape(x.kind)).join("\\n") + "\\n\\n## Security controls supplied\\n\\n" + architecture.securityControls.map(x => "- **" + x.id + ":** " + markdownEscape(x.control)).join("\\n") + "\\n\\n## Deployment units supplied\\n\\n" + architecture.deploymentUnits.map(x => "- **" + x.id + ":** " + markdownEscape(x.name)).join("\\n") + "\\n\\nThese are unverified design inputs, not security approval or deployment evidence.\\n" },
    { path: ".github/workflows/ci.yml", content: ciWorkflow() }
  ];
  if (profile === "static-web") {
    files.push({ path: "index.html", content: html(spec.productName) });
    files.push({ path: "src/styles.css", content: "body { font-family: system-ui, sans-serif; margin: 0; padding: 2rem; }\\nmain { max-width: 48rem; margin: 0 auto; }\\n" });
    files.push({ path: "src/app.mjs", content: "export function getApplicationTitle(name) { return String(name || \\"Application\\").trim(); }\\nif (typeof document !== \\"undefined\\") { const status = document.querySelector(\\"#status\\"); if (status) status.textContent = \\"Application scaffold ready.\\"; }\\n" });
    files.push({ path: "tests/app.test.mjs", content: appTest("static-web") });
  } else {
    files.push({ path: "src/app.mjs", content: nodeApp(profile) });
    files.push({ path: "tests/app.test.mjs", content: appTest(profile) });
  }
  return files;
}

/** Build an in-memory application scaffold manifest; never writes files or repositories. */
export function buildApplicationScaffold(input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return fail("input must be an object");
  const spec = validateSpec(input.specification);
  if (spec.error) return fail(spec.error);
  const architecture = validateArchitecture(input.architecture);
  if (architecture.error) return fail(architecture.error);
  if (!PROFILES.has(input.profile)) return fail("profile must be node-api, worker-api or static-web");
  if (!PACKAGE_MANAGERS.has(input.packageManager)) return fail("packageManager must be npm");
  const license = field(input.licenseId, "licenseId", 2, 80);
  if (license.error) return fail(license.error);
  const slug = typeof input.slug === "string" ? input.slug.trim() : "";
  if (!SLUG.test(slug) || slug.length > 60) return fail("slug must be a lowercase hyphen-separated package name (1-60 characters)");
  const files = buildFiles(spec.value, architecture.value, input.profile, license.value, slug);
  const paths = files.map(x => x.path);
  if (new Set(paths).size !== paths.length) return fail("generated scaffold contains duplicate paths");
  return {
    status: "PASS",
    project: { name: spec.value.productName, slug, version: spec.value.version, profile: input.profile, packageManager: input.packageManager, licenseId: license.value },
    files,
    fileCount: files.length,
    totalBytes: files.reduce((sum, file) => sum + new TextEncoder().encode(file.content).length, 0),
    generatedFrom: "CALLER_SUPPLIED_SPECIFICATION_AND_ARCHITECTURE",
    filesystemWritten: false,
    repositoryModified: false,
    dependenciesAdded: [],
    featureImplementationStatus: "SCAFFOLD_ONLY",
    securityApproved: false,
    deploymentAuthorized: false
  };
}
