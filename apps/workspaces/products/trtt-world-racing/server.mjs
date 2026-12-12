import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createHandler, makePostgrestRepository } from "./api/server.mjs";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || "0.0.0.0";
const repository = makePostgrestRepository({
  url: process.env.DATABASE_REST_URL,
  key: process.env.DATABASE_SERVICE_ROLE_KEY
});
const api = createHandler({ repository, tokenSecret: process.env.AUTH_TOKEN_SECRET });
const mime = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".mjs":"text/javascript; charset=utf-8", ".svg":"image/svg+xml", ".webmanifest":"application/manifest+json", ".json":"application/json; charset=utf-8" };

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", "http://localhost:" + port);
    if (url.pathname.startsWith("/api/")) {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const headers = new Headers();
      for (const name of ["authorization", "content-type", "x-forwarded-for", "accept"]) {
        if (req.headers[name]) headers.set(name, req.headers[name]);
      }
      const request = new Request(url, { method: req.method || "GET", headers, body: ["GET","HEAD"].includes(req.method) ? undefined : body });
      const response = await api(request);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    const pathname = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
    const target = resolve(root, "." + pathname);
    if (target !== root && !target.startsWith(root + sep)) { res.writeHead(403); res.end("Forbidden"); return; }
    const file = await readFile(target);
    res.writeHead(200, { "content-type": mime[extname(target)] || "application/octet-stream", "x-content-type-options":"nosniff", "referrer-policy":"strict-origin-when-cross-origin" });
    res.end(file);
  } catch {
    res.writeHead(404, { "content-type":"text/plain; charset=utf-8" });
    res.end("Not found");
  }
});

server.listen(port, host, () => {
  process.stdout.write("TRTT World Racing listening on " + host + ":" + port + "\n");
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
