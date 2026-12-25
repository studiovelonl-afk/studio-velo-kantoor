import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createApiHandler } from "./src/api-handler.mjs";
import { loadEncryptedEnv } from "./src/env-loader.mjs";
import { applySecurityHeaders } from "./src/security-headers.mjs";
import { createFileStore } from "./src/tasks-store.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));
const publicDir = resolve(root, "public");
const dataFile = resolve(root, "data", "tasks.json");

let envState = { encryptedConfigLoaded: false, source: "process.env" };
try {
  envState = loadEncryptedEnv({
    encPath: resolve(root, ".env.enc"),
    keyfile: resolve(root, ".velo-env.key")
  });
} catch (err) {
  console.error("Versleutelde env kon niet worden geladen:", err.message);
}

const store = createFileStore(dataFile);
const handleApi = createApiHandler({ store, envState });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8"
};

function send(res, status, headers, body) {
  res.writeHead(status, applySecurityHeaders(headers));
  res.end(body);
}

function safePublicPath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const cleaned = normalize(decoded).replace(/^(\.\.[/\\])+/, "");
  const full = resolve(publicDir, "." + cleaned);
  if (!full.startsWith(publicDir)) return null;
  return full;
}

async function readBody(req, limit = 32_768) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) {
      const err = new Error("Body is te groot.");
      err.status = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      const body = req.method === "GET" || req.method === "HEAD" ? "" : await readBody(req);
      const result = await handleApi({
        method: req.method,
        path: url.pathname,
        headers: req.headers,
        body
      });
      send(res, result.status, result.headers, req.method === "HEAD" ? "" : result.body);
      return;
    }

    let filePath = safePublicPath(url.pathname === "/" ? "/index.html" : url.pathname);
    if (!filePath) {
      send(res, 400, { "Content-Type": "text/plain; charset=utf-8" }, "Ongeldig pad");
      return;
    }
    if (existsSync(filePath) && statSync(filePath).isDirectory()) {
      filePath = join(filePath, "index.html");
    }
    if (!existsSync(filePath) || !statSync(filePath).isFile()) {
      send(res, 404, { "Content-Type": "text/plain; charset=utf-8" }, "Niet gevonden");
      return;
    }
    const type = MIME[extname(filePath)] || "application/octet-stream";
    send(res, 200, { "Content-Type": type }, readFileSync(filePath));
  } catch (err) {
    const status = err.status || 500;
    send(
      res,
      status,
      { "Content-Type": "application/json; charset=utf-8" },
      JSON.stringify({ ok: false, error: status === 413 ? "Body is te groot." : "Serverfout." })
    );
  }
});

const port = Number(process.env.PORT || 8787);
server.listen(port, "0.0.0.0", () => {
  console.log(`Studio Velo kantoor op http://127.0.0.1:${port}`);
  console.log(
    envState.encryptedConfigLoaded
      ? "Versleutelde env-config geladen (waarden worden niet getoond)."
      : "Geen versleutelde env geladen; process.env wordt gebruikt."
  );
});

export { server, handleApi };
