import {REPOSITORY} from "./protocol.mjs";

const API_ROOT = "https://api.github.com";
const [OWNER, REPO] = REPOSITORY.split("/");
const REQUIRED_PERMISSIONS = Object.freeze({
  contents:"write",
  pull_requests:"write",
  issues:"read",
  metadata:"read"
});

function base64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function pemBytes(pem) {
  if (typeof pem !== "string" || !pem.includes("BEGIN PRIVATE KEY")) {
    throw new Error("GitHub App PKCS#8 private key is not configured");
  }
  const body = pem.replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "").replace(/\s/g, "");
  const binary = atob(body);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

async function appJwt({appId, privateKey, now = Date.now()}) {
  if (!/^\d+$/.test(String(appId || ""))) throw new Error("GitHub App ID is invalid");
  const issuedAt = Math.floor(now / 1000) - 60;
  const header = base64Url(new TextEncoder().encode(JSON.stringify({alg:"RS256",typ:"JWT"})));
  const payload = base64Url(new TextEncoder().encode(JSON.stringify({
    iat:issuedAt, exp:issuedAt + 540, iss:String(appId)
  })));
  const unsigned = header + "." + payload;
  const key = await crypto.subtle.importKey(
    "pkcs8", pemBytes(privateKey),
    {name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"}, false, ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned)
  );
  return unsigned + "." + base64Url(new Uint8Array(signature));
}

function safePath(path, writeScope) {
  if (typeof path !== "string" || path.length < 1 || path.length > 240 ||
      path.startsWith("/") || path.includes("\\") ||
      path.split("/").some(part => !part || part === "." || part === "..")) {
    throw new Error("file path is invalid");
  }
  if (path === ".github" || path.startsWith(".github/") ||
      /^wrangler(?:\.|$)/i.test(path) ||
      /(^|\/)(?:\.env(?:\.|$)|secrets?)(?:\/|$)/i.test(path) ||
      /(?:private.?key|credential|token)/i.test(path)) {
    throw new Error("sensitive repository paths are not writable through this adapter");
  }
  if (!Array.isArray(writeScope) || !writeScope.includes(path)) {
    throw new Error("file path is outside the task write_scope");
  }
}

function featureBranch(branch) {
  return typeof branch === "string" &&
    /^feature\/[A-Za-z0-9._/-]+$/.test(branch) &&
    branch.split("/").every(part => part && part !== "." && part !== "..");
}

export function createGitHubAppWriteClient({
  appId, installationId, privateKey, fetchImpl = globalThis.fetch,
  clock = () => Date.now()
}) {
  if (typeof fetchImpl !== "function") throw new Error("fetch implementation is required");
  if (!/^\d+$/.test(String(installationId || ""))) throw new Error("GitHub App installation ID is invalid");

  let cachedToken = null;
  let cachedExpiry = 0;

  async function request(url, options = {}, token) {
    const response = await fetchImpl(url, {
      ...options,
      redirect:"error",
      headers:{
        "accept":"application/vnd.github+json",
        "x-github-api-version":"2022-11-28",
        ...(options.headers || {}),
        ...(token ? {authorization:"Bearer " + token} : {})
      }
    });
    if (!response || typeof response.ok !== "boolean") throw new Error("GitHub API transport returned an invalid response");
    if (!response.ok) {
      const status = Number.isInteger(response.status) ? response.status : 0;
      const error = new Error("GitHub API request failed with status " + status);
      error.statusCode = status;
      throw error;
    }
    return response.status === 204 ? null : response.json();
  }

  async function installationToken() {
    if (cachedToken && cachedExpiry - clock() > 60_000) return cachedToken;
    const jwt = await appJwt({appId,privateKey,now:clock()});
    const result = await request(
      API_ROOT + "/app/installations/" + installationId + "/access_tokens",
      {
        method:"POST",
        headers:{"content-type":"application/json"},
        body:JSON.stringify({
          repository_names:[REPO],
          permissions:REQUIRED_PERMISSIONS
        })
      },
      jwt
    );
    if (!result || typeof result.token !== "string" || typeof result.expires_at !== "string") {
      throw new Error("GitHub did not return a scoped installation token");
    }
    if (!Array.isArray(result.repositories) ||
        !result.repositories.some(item => item && item.full_name === REPOSITORY)) {
      throw new Error("installation token is not scoped to the allowlisted repository");
    }
    for (const [permission, level] of Object.entries(REQUIRED_PERMISSIONS)) {
      if (!result.permissions || result.permissions[permission] !== level) {
        throw new Error("installation token is missing required " + permission + " permission");
      }
    }
    cachedToken = result.token;
    cachedExpiry = Date.parse(result.expires_at);
    if (!Number.isFinite(cachedExpiry) || cachedExpiry <= clock()) {
      cachedToken = null; cachedExpiry = 0;
      throw new Error("GitHub installation token expiry is invalid");
    }
    return cachedToken;
  }

  async function api(url, options) {
    const token = await installationToken();
    return request(API_ROOT + url, options, token);
  }

  return Object.freeze({
    async createFeatureBranch({branch, base = "main"}) {
      if (!featureBranch(branch)) throw new Error("new branch must use a safe feature/* name");
      if (base !== "main") throw new Error("feature branches must be created from main");
      const ref = await api("/repos/" + OWNER + "/" + REPO + "/git/ref/heads/main", {method:"GET"});
      if (!ref || !ref.object || typeof ref.object.sha !== "string") throw new Error("main branch SHA could not be resolved");
      return api("/repos/" + OWNER + "/" + REPO + "/git/refs", {
        method:"POST",
        headers:{"content-type":"application/json"},
        body:JSON.stringify({ref:"refs/heads/" + branch,sha:ref.object.sha})
      });
    },

    async writeScopedFile({branch,path,content,message,writeScope}) {
      if (!featureBranch(branch)) throw new Error("writes are restricted to feature/* branches");
      safePath(path,writeScope);
      if (typeof content !== "string" || content.length > 1_000_000) throw new Error("file content must be text no larger than 1 MB");
      if (typeof message !== "string" || !message.trim() || message.length > 160) throw new Error("commit message must contain 1–160 characters");
      const existing = await api("/repos/" + OWNER + "/" + REPO + "/contents/" + path.split("/").map(encodeURIComponent).join("/") + "?ref=" + encodeURIComponent(branch), {method:"GET"})
        .catch(error => error.statusCode === 404 ? null : Promise.reject(error));
      const body = {
        message:message.trim(),
        content:base64Url(new TextEncoder().encode(content)).replace(/-/g,"+").replace(/_/g,"/"),
        branch
      };
      // GitHub Contents API expects standard Base64, including padding.
      body.content = btoa(unescape(encodeURIComponent(content)));
      if (existing && typeof existing.sha === "string") body.sha = existing.sha;
      return api("/repos/" + OWNER + "/" + REPO + "/contents/" + path.split("/").map(encodeURIComponent).join("/"), {
        method:"PUT",
        headers:{"content-type":"application/json"},
        body:JSON.stringify(body)
      });
    },

    async createPullRequest({branch,title,body}) {
      if (!featureBranch(branch)) throw new Error("pull requests may only use feature/* branches");
      if (typeof title !== "string" || !title.trim() || title.length > 256) throw new Error("pull request title is invalid");
      if (typeof body !== "string" || body.length > 20_000) throw new Error("pull request body is invalid");
      return api("/repos/" + OWNER + "/" + REPO + "/pulls", {
        method:"POST",
        headers:{"content-type":"application/json"},
        body:JSON.stringify({title:title.trim(),body,head:branch,base:"main",maintainer_can_modify:false})
      });
    }
  });
}

export {REQUIRED_PERMISSIONS};
