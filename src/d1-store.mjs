import { seedTasks } from "./catalog.mjs";

const CREATE_TASKS_SQL = `CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  titel TEXT NOT NULL,
  afdeling TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  prioriteit TEXT NOT NULL DEFAULT 'middel',
  aangemaakt_op TEXT NOT NULL,
  bijgewerkt_op TEXT NOT NULL
)`;

function rowsOf(result) {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.results)) return result.results;
  return [];
}

function mapRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    titel: row.titel,
    afdeling: row.afdeling,
    status: row.status,
    prioriteit: row.prioriteit || "middel",
    bron: seedTasks().some((task) => task.id === row.id) ? "intern" : "lokaal",
    gemaaktOp: row.aangemaakt_op,
    bijgewerktOp: row.bijgewerkt_op,
    aangemaaktOp: row.aangemaakt_op
  };
}

export function createD1Store(db) {
  if (!db || typeof db.prepare !== "function") {
    throw new Error("D1-binding DB ontbreekt.");
  }

  let ready;

  async function ensureReady() {
    if (!ready) {
      ready = (async () => {
        await db.prepare(CREATE_TASKS_SQL).run();
        const countRow = await db.prepare("SELECT COUNT(*) AS n FROM tasks").first();
        const count = Number(countRow?.n ?? countRow?.["COUNT(*)"] ?? 0);
        if (count === 0) {
          for (const task of seedTasks()) {
            await db
              .prepare(
                `INSERT OR IGNORE INTO tasks (id, titel, afdeling, status, prioriteit, aangemaakt_op, bijgewerkt_op)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`
              )
              .bind(
                task.id,
                task.titel,
                task.afdeling,
                task.status || "open",
                task.prioriteit || "middel",
                task.gemaaktOp,
                task.bijgewerktOp
              )
              .run();
          }
        }
      })();
    }
    await ready;
  }

  return {
    kind: "d1",
    async list() {
      await ensureReady();
      const result = await db
        .prepare(
          `SELECT id, titel, afdeling, status, prioriteit, aangemaakt_op, bijgewerkt_op
           FROM tasks
           ORDER BY aangemaakt_op DESC, id DESC`
        )
        .all();
      return rowsOf(result).map(mapRow);
    },
    async get(id) {
      await ensureReady();
      const row = await db
        .prepare(
          `SELECT id, titel, afdeling, status, prioriteit, aangemaakt_op, bijgewerkt_op
           FROM tasks WHERE id = ?`
        )
        .bind(id)
        .first();
      return mapRow(row);
    },
    async create(task) {
      await ensureReady();
      const prioriteit = task.prioriteit || "middel";
      const aangemaakt = task.gemaaktOp || task.aangemaaktOp || new Date().toISOString();
      const bijgewerkt = task.bijgewerktOp || aangemaakt;
      await db
        .prepare(
          `INSERT INTO tasks (id, titel, afdeling, status, prioriteit, aangemaakt_op, bijgewerkt_op)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(task.id, task.titel, task.afdeling, task.status || "open", prioriteit, aangemaakt, bijgewerkt)
        .run();
      return this.get(task.id);
    },
    async update(id, patch) {
      await ensureReady();
      const current = await this.get(id);
      if (!current) return null;
      const next = {
        titel: patch.titel ?? current.titel,
        afdeling: patch.afdeling ?? current.afdeling,
        status: patch.status ?? current.status,
        prioriteit: patch.prioriteit ?? current.prioriteit ?? "middel",
        bijgewerktOp: patch.bijgewerktOp || new Date().toISOString()
      };
      await db
        .prepare(
          `UPDATE tasks
           SET titel = ?, afdeling = ?, status = ?, prioriteit = ?, bijgewerkt_op = ?
           WHERE id = ?`
        )
        .bind(next.titel, next.afdeling, next.status, next.prioriteit, next.bijgewerktOp, id)
        .run();
      return this.get(id);
    },
    async delete(id) {
      await ensureReady();
      const current = await this.get(id);
      if (!current) return null;
      await db.prepare("DELETE FROM tasks WHERE id = ?").bind(id).run();
      return current;
    },
    async reset(next = seedTasks()) {
      await db.prepare(CREATE_TASKS_SQL).run();
      await db.prepare("DELETE FROM tasks").run();
      ready = null;
      for (const task of next) {
        await db
          .prepare(
            `INSERT INTO tasks (id, titel, afdeling, status, prioriteit, aangemaakt_op, bijgewerkt_op)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            task.id,
            task.titel,
            task.afdeling,
            task.status || "open",
            task.prioriteit || "middel",
            task.gemaaktOp || new Date().toISOString(),
            task.bijgewerktOp || task.gemaaktOp || new Date().toISOString()
          )
          .run();
      }
    }
  };
}

export function hasD1Binding(env) {
  return Boolean(env?.DB && typeof env.DB.prepare === "function");
}
