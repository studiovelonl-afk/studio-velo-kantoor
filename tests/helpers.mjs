import { createApiHandler } from "../src/api-handler.mjs";
import { createMemoryStore } from "../src/memory-store.mjs";

export function makeApi(overrides = {}) {
  const store = overrides.store || createMemoryStore();
  const handle = createApiHandler({
    store,
    envState: overrides.envState || { encryptedConfigLoaded: false, source: "process.env" }
  });
  return { store, handle };
}

export async function call(handle, method, path, body) {
  return handle({
    method,
    path,
    body: body == null ? "" : typeof body === "string" ? body : JSON.stringify(body)
  });
}

export function parse(result) {
  return JSON.parse(result.body);
}
