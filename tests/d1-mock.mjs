function normalize(sql) {
  return String(sql || "").replace(/\s+/g, " ").trim();
}

export function createD1Mock(initial = []) {
  const rows = initial.map((row) => ({ ...row }));

  function execute(sql, params = []) {
    const statement = normalize(sql);

    if (/^CREATE TABLE IF NOT EXISTS tasks/i.test(statement)) {
      return { kind: "run", success: true, meta: { changes: 0 } };
    }

    if (/^SELECT COUNT\(\*\) AS n FROM tasks$/i.test(statement)) {
      return { kind: "first", row: { n: rows.length }, results: [{ n: rows.length }] };
    }

    if (/^SELECT .+ FROM tasks WHERE id = \?$/i.test(statement)) {
      const row = rows.find((item) => item.id === params[0]) || null;
      return { kind: "first", row, results: row ? [{ ...row }] : [] };
    }

    if (/^SELECT .+ FROM tasks ORDER BY /i.test(statement)) {
      const sorted = [...rows].sort((a, b) => {
        const byDate = String(b.aangemaakt_op).localeCompare(String(a.aangemaakt_op));
        if (byDate) return byDate;
        return String(b.id).localeCompare(String(a.id));
      });
      return { kind: "all", results: sorted.map((row) => ({ ...row })) };
    }

    if (/^INSERT OR IGNORE INTO tasks /i.test(statement) || /^INSERT INTO tasks /i.test(statement)) {
      const [id, titel, afdeling, status, prioriteit, aangemaakt_op, bijgewerkt_op] = params;
      if (rows.some((row) => row.id === id)) {
        if (/INSERT OR IGNORE/i.test(statement)) {
          return { kind: "run", success: true, meta: { changes: 0 } };
        }
        throw new Error("UNIQUE constraint failed: tasks.id");
      }
      rows.push({ id, titel, afdeling, status, prioriteit, aangemaakt_op, bijgewerkt_op });
      return { kind: "run", success: true, meta: { changes: 1 } };
    }

    if (/^UPDATE tasks SET /i.test(statement)) {
      const [titel, afdeling, status, prioriteit, bijgewerkt_op, id] = params;
      const idx = rows.findIndex((row) => row.id === id);
      if (idx < 0) return { kind: "run", success: true, meta: { changes: 0 } };
      rows[idx] = { ...rows[idx], titel, afdeling, status, prioriteit, bijgewerkt_op };
      return { kind: "run", success: true, meta: { changes: 1 } };
    }

    if (/^DELETE FROM tasks WHERE id = \?$/i.test(statement)) {
      const idx = rows.findIndex((row) => row.id === params[0]);
      if (idx < 0) return { kind: "run", success: true, meta: { changes: 0 } };
      rows.splice(idx, 1);
      return { kind: "run", success: true, meta: { changes: 1 } };
    }

    if (/^DELETE FROM tasks$/i.test(statement)) {
      const changes = rows.length;
      rows.splice(0, rows.length);
      return { kind: "run", success: true, meta: { changes } };
    }

    throw new Error("Onbekende D1-mock query: " + statement);
  }

  function bound(sql, params) {
    return {
      async all() {
        const result = execute(sql, params);
        return { results: result.results || (result.row ? [result.row] : []), success: true };
      },
      async first() {
        const result = execute(sql, params);
        if (result.kind === "first") return result.row;
        return (result.results && result.results[0]) || null;
      },
      async run() {
        const result = execute(sql, params);
        return { success: result.success !== false, meta: result.meta || { changes: 0 } };
      }
    };
  }

  return {
    prepare(sql) {
      const statement = bound(sql, []);
      return {
        bind(...params) {
          return bound(sql, params);
        },
        all: () => statement.all(),
        first: () => statement.first(),
        run: () => statement.run()
      };
    },
    _rows: rows
  };
}
