import {REPOSITORY} from "./protocol.mjs";

const API_ROOT = "https://api.github.com";
const [OWNER, REPO] = REPOSITORY.split("/");
const REQUIRED_PERMISSIONS = Object.freeze({
  contents:"write",
  pull_requests:"write",
  issues:"read",
  metadata:"read"
});

function base64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64Url(bytes) {
  return base64(bytes).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function derLength(length) {
  if (length < 128) return Uint8Array.of(length);
  const bytes = [];
  let value = length;
  while (value > 0) { bytes.unshift(value & 255); value >>>= 8; }
  return Uint8Array.of(0x80 | bytes.length, ...bytes);
}

function der(tag, value) {
  const length = derLength(value.length);
  const result = new Uint8Array(1 + length.length + value.length);
  result[0] = tag;
  result.set(length, 1);
  result.set(value, 1 + length.length);
  return result;
}

function concatBytes(...arrays) {
  const result = new Uint8Array(arrays.reduce((sum, item) => sum + item.length, 0));
  let offset = 0;
  for (const item of arrays) { result.set(item, offset); offset += item.length; }
  return result;
}

function pkcs1ToPkcs8(pkcs1) {
  const version = Uint8Array.of(0x02,0x01,0x00);
  const rsaAlgorithm = Uint8Array.of(
    0x30,0x0d,0x06,0x09,0x2a,0x86,0x48,0x86,0xf7,0x0d,0x01,0x01,0x01,0x05,0x00
  );
  return der(0x30, concatBytes(version,rsaAlgorithm,der(0x04,pkcs1)));
}

function pemBytes(pem) {
  if (typeof pem !== "string") throw new Error("GitHub App private key is not configured");
  const pkcs8 = pem.match(/-----BEGIN PRIVATE KEY-----([\s\S]*?)-----END PRIVATE KEY-----/);
  const pkcs1 = pem.match(/-----BEGIN RSA PRIVATE KEY-----([\s\S]*?)-----END RSA PRIVATE KEY-----/);
  if (!pkcs8 && !pkcs1) throw new Error("GitHub App private key must be PKCS#8 or RSA PKCS#1 PEM");
  const binary = atob((pkcs8 ? pkcs8[1] : pkcs1[1]).replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
  return pkcs8 ? bytes : pkcs1ToPkcs8(bytes);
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
      path.startsWith("/") || path.includes("\\") || /[\u0000-\u001f\u007f]/.test(path) ||
      path.split("/").some(part => !part || part === "." || part === "..")) {
    throw new Error("file path is invalid");
  }
  const lower = path.toLowerCase();
  if (path === ".github" || path.startsWith(".github/") ||
      path === ".git" || path.startsWith(".git/") ||
      /^wrangler(?:\.|$)/i.test(path) ||
      /(^|\/)(?:\.env(?:\.|$)|secrets?)(?:\/|$)/i.test(path) ||
      /(?:private.?key|credential|token)/i.test(path) ||
      /(^|\/)(?:\.ssh|\.npmrc|\.pypirc|auth\.json|credentials?\.json)(?:\/|$)/i.test(path) ||
      /(^|\/)(?:id_rsa|id_ed25519)(?:\.|$)/i.test(path) ||
      /\.(?:pem|key|p12|pfx|keystore)$/i.test(lower)) {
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

export function buildFeatureBranchName({triggerId, summary, date}) {
  if (!Number.isInteger(triggerId) || triggerId < 1 || triggerId > 100) {
    throw new Error("triggerId must be an integer from 1 through 100");
  }
  if (typeof summary !== "string" || summary.trim().length < 3 || summary.trim().length > 120) {
    throw new Error("summary must contain 3–120 characters");
  }
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error("date must use YYYY-MM-DD format");
  }
  const parsed = new Date(date + "T00:00:00.000Z");
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new Error("date must be a real calendar date");
  }
  const slug = summary.trim().normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "") || "task";
  const branch = "feature/t" + String(triggerId).padStart(3, "0") + "-" +
    slug + "-" + date.replace(/-/g, "");
  if (!featureBranch(branch) || branch.length > 100) {
    throw new Error("generated feature branch name is invalid");
  }
  return branch;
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
    async readScopedFile({path,readScope,ref = "main"}) {
      if (ref !== "main" && !featureBranch(ref)) throw new Error("reads are restricted to main or a safe feature/* branch");
      safePath(path,readScope);
      const result = await api("/repos/" + OWNER + "/" + REPO + "/contents/" +
        path.split("/").map(encodeURIComponent).join("/") + "?ref=" + encodeURIComponent(ref), {method:"GET"});
      if (!result || result.type !== "file" || typeof result.content !== "string" ||
          result.encoding !== "base64") throw new Error("GitHub path is not a readable file");
      const binary = atob(result.content.replace(/\\s/g,""));
      const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
      return {path,sha:result.sha,size:bytes.length,content:new TextDecoder("utf-8",{fatal:true}).decode(bytes)};
    },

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

    async createFeatureBranchFromRequest({triggerId, summary, date}) {
      const branch = buildFeatureBranchName({triggerId,summary,date});
      try {
        const existing = await api("/repos/" + OWNER + "/" + REPO + "/branches/" +
          encodeURIComponent(branch), {method:"GET"});
        if (existing) throw new Error("feature branch already exists: " + branch);
      } catch (error) {
        if (error.statusCode !== 404) {
          if (error.message && error.message.startsWith("feature branch already exists:")) throw error;
          throw new Error("feature branch existence check failed; no branch was created");
        }
      }
      const ref = await api("/repos/" + OWNER + "/" + REPO + "/git/ref/heads/main", {method:"GET"});
      if (!ref || !ref.object || typeof ref.object.sha !== "string") {
        throw new Error("main branch SHA could not be resolved; no branch was created");
      }
      const created = await api("/repos/" + OWNER + "/" + REPO + "/git/refs", {
        method:"POST",
        headers:{"content-type":"application/json"},
        body:JSON.stringify({ref:"refs/heads/" + branch,sha:ref.object.sha})
      });
      return {
        branch,
        base:"main",
        base_sha:ref.object.sha,
        created:true,
        commit_sha:created && created.object && typeof created.object.sha === "string"
          ? created.object.sha : ref.object.sha
      };
    },

    async writeScopedFile({branch,path,content,message,writeScope,expectedSha}) {
      if (!featureBranch(branch)) throw new Error("writes are restricted to feature/* branches");
      safePath(path,writeScope);
      if (typeof content !== "string") throw new Error("file content must be UTF-8 text");
      const bytes = new TextEncoder().encode(content);
      if (bytes.length > 1_000_000) throw new Error("file content must be no larger than 1 MB when UTF-8 encoded");
      if (typeof message !== "string" || !message.trim() || message.length > 160 ||
          /[\u0000-\u001f\u007f]/.test(message)) {
        throw new Error("commit message must contain 1–160 printable characters");
      }
      if (expectedSha !== undefined && expectedSha !== null &&
          (typeof expectedSha !== "string" || !/^[a-f0-9]{40}$/i.test(expectedSha))) {
        throw new Error("expectedSha must be a 40-character Git blob SHA");
      }
      const pathUrl = path.split("/").map(encodeURIComponent).join("/");
      const existing = await api("/repos/" + OWNER + "/" + REPO + "/contents/" + pathUrl +
        "?ref=" + encodeURIComponent(branch), {method:"GET"})
        .catch(error => error.statusCode === 404 ? null : Promise.reject(error));
      const body = {
        message:message.trim(),
        content:base64(bytes),
        branch
      };
      if (existing !== null) {
        if (!existing || existing.type !== "file" || typeof existing.sha !== "string") {
          throw new Error("target path is not a regular GitHub file; write refused");
        }
        if (!expectedSha) {
          throw new Error("existing file update requires expectedSha; overwrite refused");
        }
        if (existing.sha !== expectedSha) {
          throw new Error("existing file SHA does not match expectedSha; write refused");
        }
        body.sha = expectedSha;
      } else if (expectedSha) {
        throw new Error("expectedSha was supplied but target file does not exist; write refused");
      }
      return api("/repos/" + OWNER + "/" + REPO + "/contents/" + pathUrl, {
        method:"PUT",
        headers:{"content-type":"application/json"},
        body:JSON.stringify(body)
      });
    },

    async createPullRequest({branch,title,body,base="main",draft=false}) {
      if (!featureBranch(branch)) throw new Error("pull requests may only use feature/* head branches");
      const safeBase = typeof base === "string" &&
        (base === "main" || /^feature\/[A-Za-z0-9._/-]+$/.test(base)) &&
        base.split("/").every(part => part && part !== "." && part !== "..");
      if (!safeBase) throw new Error("pull request base must be main or a safe feature/* branch");
      if (branch === base) throw new Error("pull request head and base branches must differ");
      if (typeof title !== "string" || !title.trim() || title.trim().length > 120 ||
          /[\u0000-\u001f\u007f]/.test(title)) {
        throw new Error("pull request title must contain 1–120 printable characters");
      }
      if (typeof body !== "string" || !body.trim() || body.length > 20_000 ||
          /[\u0000\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(body)) {
        throw new Error("pull request body must contain 1–20,000 characters without invalid control characters");
      }
      if (typeof draft !== "boolean") throw new Error("draft must be a boolean");
      const query = "?state=all&head=" + encodeURIComponent(OWNER + ":" + branch) +
        "&base=" + encodeURIComponent(base) + "&per_page=100";
      const existing = await api("/repos/" + OWNER + "/" + REPO + "/pulls" + query, {method:"GET"});
      if (!Array.isArray(existing)) throw new Error("pull request lookup returned an invalid response; creation refused");
      if (existing.length > 0) {
        const match = existing.find(item => item.head?.ref === branch && item.base?.ref === base);
        if (!match) throw new Error("pull request lookup returned an ambiguous result; creation refused");
        if (match.state !== "open") {
          throw new Error("a closed pull request already exists for this head/base pair; duplicate creation refused");
        }
        return {...match,reused:true};
      }
      const created = await api("/repos/" + OWNER + "/" + REPO + "/pulls", {
        method:"POST",
        headers:{"content-type":"application/json"},
        body:JSON.stringify({
          title:title.trim(),body,head:branch,base,draft,
          maintainer_can_modify:false
        })
      });
      return {...created,reused:false};
    }
  });
}

export {REQUIRED_PERMISSIONS};
