import { createApiHandler } from "./api-handler.mjs";
import { createMemoryStore } from "./memory-store.mjs";

let handleApi;

export function getEdgeApiHandler(options = {}) {
  if (!handleApi || options.reset) {
    handleApi = createApiHandler({
      store: options.store || createMemoryStore(),
      envState: options.envState || {
        encryptedConfigLoaded: false,
        source: "process.env"
      }
    });
  }
  return handleApi;
}

export async function handleEdgeRequest(request, options = {}) {
  const url = new URL(request.url);
  const method = request.method || "GET";
  const body = method === "GET" || method === "HEAD" ? "" : await request.text();
  const result = await getEdgeApiHandler(options)({
    method,
    path: url.pathname,
    headers: Object.fromEntries(request.headers.entries()),
    body
  });
  return new Response(method === "HEAD" ? "" : result.body, {
    status: result.status,
    headers: result.headers
  });
}
