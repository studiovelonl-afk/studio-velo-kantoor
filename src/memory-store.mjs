import { DEPARTMENT_IDS, TASK_STATUSES, seedTasks } from "./catalog.mjs";
import { sanitizeText } from "./sanitize.mjs";

function newTaskId() {
  if (globalThis.crypto?.randomUUID) return "taak-" + globalThis.crypto.randomUUID();
  return "taak-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function createMemoryStore(initial = seedTasks()) {
  let tasks = clone(initial);
  return {
    kind: "memory",
    list() {
      return clone(tasks);
    },
    get(id) {
      return clone(tasks.find((t) => t.id === id) || null);
    },
    create(task) {
      tasks = [clone(task), ...tasks];
      return clone(task);
    },
    update(id, patch) {
      const idx = tasks.findIndex((t) => t.id === id);
      if (idx < 0) return null;
      tasks[idx] = { ...tasks[idx], ...clone(patch) };
      return clone(tasks[idx]);
    },
    delete(id) {
      const idx = tasks.findIndex((t) => t.id === id);
      if (idx < 0) return null;
      const [removed] = tasks.splice(idx, 1);
      return clone(removed);
    },
    reset(next = seedTasks()) {
      tasks = clone(next);
    }
  };
}

export function validateNewTask(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "Taak moet een JSON-object zijn." };
  }
  const titel = sanitizeText(input.titel ?? input.title, 140);
  if (titel.length < 3) {
    return { ok: false, error: "Titel moet minstens 3 tekens zijn." };
  }
  const afdeling = sanitizeText(input.afdeling ?? input.department, 40).toLowerCase();
  if (!DEPARTMENT_IDS.includes(afdeling)) {
    return { ok: false, error: "Onbekende afdeling." };
  }
  const statusRaw = sanitizeText(input.status ?? "open", 16).toLowerCase() || "open";
  if (!TASK_STATUSES.includes(statusRaw)) {
    return { ok: false, error: "Status moet open, bezig of klaar zijn." };
  }
  const now = new Date().toISOString();
  return {
    ok: true,
    task: {
      id: newTaskId(),
      titel,
      afdeling,
      status: statusRaw,
      bron: "lokaal",
      gemaaktOp: now,
      bijgewerktOp: now
    }
  };
}

export function validateTaskPatch(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "Wijziging moet een JSON-object zijn." };
  }
  const patch = {};
  if (input.titel != null || input.title != null) {
    const titel = sanitizeText(input.titel ?? input.title, 140);
    if (titel.length < 3) return { ok: false, error: "Titel moet minstens 3 tekens zijn." };
    patch.titel = titel;
  }
  if (input.status != null) {
    const status = sanitizeText(input.status, 16).toLowerCase();
    if (!TASK_STATUSES.includes(status)) {
      return { ok: false, error: "Status moet open, bezig of klaar zijn." };
    }
    patch.status = status;
  }
  if (input.afdeling != null || input.department != null) {
    const afdeling = sanitizeText(input.afdeling ?? input.department, 40).toLowerCase();
    if (!DEPARTMENT_IDS.includes(afdeling)) {
      return { ok: false, error: "Onbekende afdeling." };
    }
    patch.afdeling = afdeling;
  }
  if (!Object.keys(patch).length) {
    return { ok: false, error: "Geen geldige velden om bij te werken." };
  }
  patch.bijgewerktOp = new Date().toISOString();
  return { ok: true, patch };
}
