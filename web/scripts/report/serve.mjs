/*
 * Tiny static file server for the built export (out/). The export uses
 * directory URLs (trailingSlash: true), so "/" -> out/index.html and
 * "/reference/sem-facts/" -> out/reference/sem-facts/index.html. No
 * dependency on a serve package — the report runner owns the process
 * lifecycle and just needs a dumb file server.
 */
import http from "node:http";
import { promises as fs } from "node:fs";
import path from "node:path";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".map": "application/json",
};

async function resolveFile(root, urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const safe = path.normalize(decoded).replace(/^(\.\.[/\\])+/, "");
  const base = path.join(root, safe);
  // Exact file (assets), then directory index (trailingSlash export).
  for (const candidate of [
    base,
    path.join(base, "index.html"),
    // tolerate extensionless link to an .html file
    `${base}.html`,
  ]) {
    try {
      const stat = await fs.stat(candidate);
      if (stat.isFile()) return candidate;
    } catch {
      /* keep looking */
    }
  }
  return null;
}

export function startStaticServer(root) {
  const debug = process.env.SERVE_LOG_REQUESTS === "1";
  const server = http.createServer((req, res) => {
    const t0 = Date.now();
    if (debug) console.error(`[serve] ${req.method} ${req.url} ae=${req.headers["accept-encoding"] ?? "-"}`);
    res.on("finish", () => {
      if (debug) console.error(`[serve] -> ${res.statusCode} ${req.url} ${Date.now() - t0}ms`);
    });
    resolveFile(root, req.url ?? "/")
      .then(async (file) => {
        if (!file) {
          res.writeHead(404, { "Content-Type": "text/plain" });
          res.end(`not found: ${req.url}`);
          return;
        }
        const body = await fs.readFile(file);
        // No Content-Length: Cypress injects its runner into HTML/JS it
        // proxies, and an explicit length then disagrees with the rewritten
        // body — the browser hangs waiting for bytes that never come. Let
        // Node frame the response (chunked) instead.
        res.writeHead(200, {
          "Content-Type": MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream",
          "Cache-Control": "no-store",
        });
        res.end(body);
      })
      .catch((err) => {
        res.writeHead(500, { "Content-Type": "text/plain" });
        res.end(`server error: ${err?.message ?? err}`);
      });
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    // Port 0 = pick a free one; never 3000/4173 by construction.
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({
        port,
        url: `http://127.0.0.1:${port}`,
        close: () => new Promise((done) => server.close(() => done())),
      });
    });
  });
}
