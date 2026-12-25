import { createApiHandler } from "./api-handler.mjs";
import { createD1Store, hasD1Binding } from "./d1-store.mjs";
import { createMemoryStore } from "./memory-store.mjs";

let memoryHandler;
const d1Handlers = new WeakMap();

const DEFAULT_ENV_STATE = {
  encryptedConfigLoaded: false,
  source: "process.env"
};

export function getEdgeApiHandler(options = {}) {
  if (options.reset) {
    memoryHandler = null;
  }

  const envState = options.envState || DEFAULT_ENV_STATE;
  const db = options.env?.DB || options.db;

  if (hasD1Binding({ DB: db })) {
    if (options.store) {
      return createApiHandler({
        store: options.store,
        envState,
        opslag: "cloudflare-d1"
      });
    }
    let handler = d1Handlers.get(db);
    if (!handler || options.reset) {
      handler = createApiHandler({
        store: createD1Store(db),
        envState,
        opslag: "cloudflare-d1"
      });
      d1Handlers.set(db, handler);
    }
    return handler;
  }

  if (!memoryHandler || options.reset) {
    memoryHandler = createApiHandler({
      store: options.store || createMemoryStore(),
      envState,
      opslag: "geheugen"
    });
  }
  return memoryHandler;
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
