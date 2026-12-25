import { createApiHandler } from "../../src/api-handler.mjs";
import { loadEncryptedEnv } from "../../src/env-loader.mjs";
import { createMemoryStore } from "../../src/memory-store.mjs";

let envState = { encryptedConfigLoaded: false, source: "process.env" };
try {
  envState = loadEncryptedEnv();
} catch {
  envState = { encryptedConfigLoaded: false, source: "process.env" };
}

const store = createMemoryStore();
const handleApi = createApiHandler({ store, envState });

function requestPath(event) {
  const raw = event.rawUrl || event.path || "/";
  try {
    const url = new URL(raw, "https://studio-velo-kantoor.netlify.app");
    if (url.pathname.startsWith("/api")) return url.pathname;
  } catch {
    // ignore
  }
  const splat = event.path || "";
  if (splat.startsWith("/.netlify/functions/api")) {
    const rest = splat.replace("/.netlify/functions/api", "") || "/";
    return "/api" + (rest.startsWith("/") ? rest : "/" + rest);
  }
  return splat.startsWith("/api") ? splat : "/api" + splat;
}

export async function handler(event) {
  const method = event.httpMethod || event.method || "GET";
  const body = event.isBase64Encoded
    ? Buffer.from(event.body || "", "base64").toString("utf8")
    : event.body || "";
  const result = await handleApi({
    method,
    path: requestPath(event),
    headers: event.headers || {},
    body
  });
  return {
    statusCode: result.status,
    headers: result.headers,
    body: method === "HEAD" ? "" : result.body
  };
}

export default async function netlifyHandler(request) {
  const url = new URL(request.url);
  const body = request.method === "GET" || request.method === "HEAD" ? "" : await request.text();
  const result = await handleApi({
    method: request.method,
    path: url.pathname,
    headers: Object.fromEntries(request.headers.entries()),
    body
  });
  return new Response(request.method === "HEAD" ? "" : result.body, {
    status: result.status,
    headers: result.headers
  });
}
