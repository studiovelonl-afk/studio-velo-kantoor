import { FALLBACK_STATE, FALLBACK_TASKS } from "./fallback-catalog.js";

async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: { Accept: "application/json", ...(options.body ? { "Content-Type": "application/json" } : {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || "API-fout");
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export async function loadOfficeBundle() {
  try {
    const [health, state, tasks] = await Promise.all([
      request("/api/health"),
      request("/api/office/state"),
      request("/api/tasks")
    ]);
    return { live: true, health, state, tasks: tasks.taken || [], samenvatting: tasks.samenvatting };
  } catch {
    return {
      live: false,
      health: { ok: false, status: "statisch", versie: FALLBACK_STATE.versie, omgeving: { encryptedConfigLoaded: false, bron: "statisch" } },
      state: FALLBACK_STATE,
      tasks: FALLBACK_TASKS.map((t) => ({ ...t })),
      samenvatting: FALLBACK_STATE.taken
    };
  }
}

export async function createTask(payload) {
  return request("/api/tasks", { method: "POST", body: JSON.stringify(payload) });
}

export async function patchTask(id, payload) {
  return request("/api/tasks/" + encodeURIComponent(id), { method: "PATCH", body: JSON.stringify(payload) });
}

export async function checkHeaders(text) {
  return request("/api/security/headers-check", { method: "POST", body: JSON.stringify({ tekst: text }) });
}

export function localHeaderFallback(text) {
  const lines = String(text || "").split(/\r?\n/);
  const headers = {};
  for (const line of lines) {
    const idx = line.indexOf(":");
    if (idx > 0) headers[line.slice(0, idx).trim().toLowerCase()] = line.slice(idx + 1).trim();
  }
  const needed = [
    ["content-security-policy", "Content-Security-Policy"],
    ["x-content-type-options", "X-Content-Type-Options"],
    ["x-frame-options", "X-Frame-Options"],
    ["referrer-policy", "Referrer-Policy"],
    ["permissions-policy", "Permissions-Policy"]
  ];
  const missing = needed.filter(([key]) => !headers[key]).map(([, label]) => label);
  const score = Math.round(((needed.length - missing.length) / needed.length) * 100);
  return {
    ok: true,
    score,
    oordeel: score >= 80 ? "redelijk" : "matig",
    samenvatting: "Statische lokale check zonder backend. Score " + score + "/100.",
    aanbevelingen: missing.map((h) => "Voeg " + h + " toe.")
  };
}
