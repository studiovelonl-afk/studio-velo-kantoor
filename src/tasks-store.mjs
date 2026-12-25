import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { seedTasks } from "./catalog.mjs";

export { createMemoryStore, validateNewTask, validateTaskPatch } from "./memory-store.mjs";

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function createFileStore(filePath) {
  const path = resolve(filePath);
  function read() {
    if (!existsSync(path)) return seedTasks();
    try {
      const data = JSON.parse(readFileSync(path, "utf8"));
      return Array.isArray(data?.tasks) ? data.tasks : seedTasks();
    } catch {
      return seedTasks();
    }
  }
  function write(tasks) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, JSON.stringify({ tasks }, null, 2));
  }
  return {
    kind: "file",
    list() {
      return clone(read());
    },
    get(id) {
      return clone(read().find((t) => t.id === id) || null);
    },
    create(task) {
      const tasks = [clone(task), ...read()];
      write(tasks);
      return clone(task);
    },
    update(id, patch) {
      const tasks = read();
      const idx = tasks.findIndex((t) => t.id === id);
      if (idx < 0) return null;
      tasks[idx] = { ...tasks[idx], ...clone(patch) };
      write(tasks);
      return clone(tasks[idx]);
    },
    delete(id) {
      const tasks = read();
      const idx = tasks.findIndex((t) => t.id === id);
      if (idx < 0) return null;
      const [removed] = tasks.splice(idx, 1);
      write(tasks);
      return clone(removed);
    },
    reset(next = seedTasks()) {
      write(clone(next));
    }
  };
}
