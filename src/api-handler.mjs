import { VERSION, DEPARTMENTS, PACKAGES, REVENUE, ZERO_STATE, summarizeTasks } from "./catalog.mjs";
import { applySecurityHeaders, analyzeSecurityHeaders } from "./security-headers.mjs";
import { parseJsonBody } from "./sanitize.mjs";
import { validateNewTask, validateTaskPatch } from "./memory-store.mjs";

const startedAt = Date.now();

function json(status, body, extraHeaders = {}) {
  return {
    status,
    headers: applySecurityHeaders({
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders
    }),
    body: JSON.stringify(body)
  };
}

function methodNotAllowed(allow) {
  return json(405, { ok: false, error: "Methode niet toegestaan." }, { Allow: allow });
}

export function normalizeApiPath(pathname) {
  let path = String(pathname || "/");
  try {
    path = decodeURIComponent(path);
  } catch {
    // keep raw path
  }
  path = path.split("?")[0];
  path = path.replace(/\/+$/, "") || "/";
  path = path.replace(/^\/\.netlify\/functions\/api/, "") || "/";
  if (path === "/api") return "/";
  if (path.startsWith("/api/")) path = path.slice(4);
  if (!path.startsWith("/")) path = "/" + path;
  return path;
}

export function createApiHandler({ store, envState = {}, version = VERSION } = {}) {
  if (!store) throw new Error("Takenopslag ontbreekt.");

  return async function handleApi(request) {
    const method = String(request.method || "GET").toUpperCase();
    const path = normalizeApiPath(request.path || request.url || "/");

    if (path === "/health") {
      if (method !== "GET" && method !== "HEAD") return methodNotAllowed("GET, HEAD");
      return json(200, {
        ok: true,
        service: "studio-velo-kantoor",
        status: "ok",
        versie: version,
        uptimeSeconden: Math.max(0, Math.round((Date.now() - startedAt) / 1000)),
        omgeving: {
          encryptedConfigLoaded: Boolean(envState.encryptedConfigLoaded),
          bron: envState.source || "process.env"
        },
        omzet: REVENUE.weergave
      });
    }

    if (path === "/office/state") {
      if (method !== "GET" && method !== "HEAD") return methodNotAllowed("GET, HEAD");
      const tasks = store.list();
      return json(200, {
        ok: true,
        studio: "Studio Velo",
        versie: version,
        waarheid: "Geen verzonnen klanten, reviews of omzet. Omzet blijft €0.",
        cijfers: ZERO_STATE,
        afdelingen: DEPARTMENTS,
        pakketten: PACKAGES,
        taken: summarizeTasks(tasks)
      });
    }

    if (path === "/tasks") {
      if (method === "GET" || method === "HEAD") {
        const tasks = store.list();
        return json(200, { ok: true, taken: tasks, samenvatting: summarizeTasks(tasks) });
      }
      if (method === "POST") {
        const parsed = parseJsonBody(request.body);
        if (!parsed.ok) return json(400, { ok: false, error: parsed.error });
        const valid = validateNewTask(parsed.value);
        if (!valid.ok) return json(400, { ok: false, error: valid.error });
        const created = store.create(valid.task);
        return json(201, { ok: true, taak: created });
      }
      return methodNotAllowed("GET, HEAD, POST");
    }

    const taskMatch = path.match(/^\/tasks\/([^/]+)$/);
    if (taskMatch) {
      const id = taskMatch[1];
      if (method === "GET" || method === "HEAD") {
        const task = store.get(id);
        if (!task) return json(404, { ok: false, error: "Taak niet gevonden." });
        return json(200, { ok: true, taak: task });
      }
      if (method === "PATCH") {
        const parsed = parseJsonBody(request.body);
        if (!parsed.ok) return json(400, { ok: false, error: parsed.error });
        const valid = validateTaskPatch(parsed.value);
        if (!valid.ok) return json(400, { ok: false, error: valid.error });
        const updated = store.update(id, valid.patch);
        if (!updated) return json(404, { ok: false, error: "Taak niet gevonden." });
        return json(200, { ok: true, taak: updated });
      }
      return methodNotAllowed("GET, HEAD, PATCH");
    }

    if (path === "/security/headers-check") {
      if (method !== "POST") return methodNotAllowed("POST");
      const parsed = parseJsonBody(request.body);
      if (!parsed.ok) return json(400, { ok: false, error: parsed.error });
      const payload = parsed.value?.headers ?? parsed.value?.tekst ?? parsed.value;
      const analysis = analyzeSecurityHeaders(payload);
      if (!analysis.ok) return json(400, { ok: false, error: analysis.error });
      return json(200, analysis);
    }

    if (path === "/" || path === "") {
      if (method !== "GET" && method !== "HEAD") return methodNotAllowed("GET, HEAD");
      return json(200, {
        ok: true,
        service: "studio-velo-kantoor",
        endpoints: [
          "GET /api/health",
          "GET /api/office/state",
          "GET /api/tasks",
          "POST /api/tasks",
          "GET /api/tasks/:id",
          "PATCH /api/tasks/:id",
          "POST /api/security/headers-check"
        ]
      });
    }

    return json(404, { ok: false, error: "Niet gevonden." });
  };
}
