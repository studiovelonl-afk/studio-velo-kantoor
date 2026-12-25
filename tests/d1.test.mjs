import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createD1Store } from "../src/d1-store.mjs";
import { createApiHandler } from "../src/api-handler.mjs";
import { handleEdgeRequest } from "../src/edge-api.mjs";
import worker from "../src/worker.mjs";
import { PACKAGES, seedTasks } from "../src/catalog.mjs";
import { createD1Mock } from "./d1-mock.mjs";
import { call, parse } from "./helpers.mjs";

function makeD1Api(db = createD1Mock()) {
  const store = createD1Store(db);
  const handle = createApiHandler({
    store,
    envState: { encryptedConfigLoaded: false, source: "process.env" },
    opslag: "cloudflare-d1"
  });
  return { db, store, handle };
}

describe("D1 persistence adapter", () => {
  it("auto-seeds the 7 internal tasks when the table is empty", async () => {
    const { handle, db } = makeD1Api();
    const listed = parse(await call(handle, "GET", "/api/tasks"));
    assert.equal(listed.taken.length, 7);
    assert.equal(listed.samenvatting.totaal, 7);
    assert.equal(db._rows.length, 7);
    const ids = listed.taken.map((task) => task.id).sort();
    assert.deepEqual(ids, seedTasks().map((task) => task.id).sort());
  });

  it("reads, creates, patches and deletes tasks in D1", async () => {
    const { handle } = makeD1Api();
    const createdRes = await call(handle, "POST", "/api/tasks", {
      titel: "D1 taak nalopen",
      afdeling: "backend-qa"
    });
    assert.equal(createdRes.status, 201);
    const created = parse(createdRes).taak;
    assert.equal(created.status, "open");
    assert.equal(created.titel, "D1 taak nalopen");

    const listed = parse(await call(handle, "GET", "/api/tasks"));
    assert.equal(listed.taken.length, 8);
    assert.equal(listed.taken.some((task) => task.id === created.id), true);

    const one = parse(await call(handle, "GET", "/api/tasks/" + created.id));
    assert.equal(one.taak.titel, "D1 taak nalopen");

    const patched = parse(await call(handle, "PATCH", "/api/tasks/" + created.id, { status: "bezig" }));
    assert.equal(patched.taak.status, "bezig");

    const afterPatch = parse(await call(handle, "GET", "/api/tasks/" + created.id));
    assert.equal(afterPatch.taak.status, "bezig");

    const removed = await call(handle, "DELETE", "/api/tasks/" + created.id);
    assert.equal(removed.status, 200);
    assert.equal(parse(removed).verwijderd, created.id);

    const missing = await call(handle, "GET", "/api/tasks/" + created.id);
    assert.equal(missing.status, 404);

    const remaining = parse(await call(handle, "GET", "/api/tasks"));
    assert.equal(remaining.taken.length, 7);
  });

  it("keeps /api/office/state task counts aligned with D1", async () => {
    const { handle } = makeD1Api();
    await call(handle, "POST", "/api/tasks", { titel: "Kantoorstatus D1", afdeling: "directie" });
    const tasks = parse(await call(handle, "GET", "/api/tasks"));
    const state = parse(await call(handle, "GET", "/api/office/state"));
    assert.equal(state.taken.totaal, tasks.taken.length);
    assert.equal(state.cijfers.omzet.weergave, "€0");
    assert.equal(state.cijfers.klanten, 0);
    const paypal = state.pakketten.filter((pkg) => pkg.paypalUrl).map((pkg) => pkg.paypalUrl).sort();
    assert.deepEqual(
      paypal,
      PACKAGES.filter((pkg) => pkg.paypalUrl).map((pkg) => pkg.paypalUrl).sort()
    );
    assert.equal(paypal.length, 5);
  });

  it("reports cloudflare-d1 storage when env.DB is passed", async () => {
    const db = createD1Mock();
    const health = await handleEdgeRequest(new Request("https://studio-velo-kantoor.pages.dev/api/health"), {
      env: { DB: db }
    });
    const body = await health.json();
    assert.equal(body.opslag, "cloudflare-d1");
    assert.equal(body.uptimeSeconden >= 0 && body.uptimeSeconden < 300, true);
    assert.equal(body.uptimeSeconden < 1_000_000_000, true);
    assert.equal(JSON.stringify(body).includes("2ce10806-3c30-4cc6-a0a7-972d3777092e"), false);

    const workerHealth = await worker.fetch(new Request("https://studio-velo-kantoor.pages.dev/api/health"), { DB: db });
    assert.equal((await workerHealth.json()).opslag, "cloudflare-d1");
  });

  it("falls back to memory storage when env.DB is absent", async () => {
    const health = await handleEdgeRequest(new Request("https://studio-velo-kantoor.pages.dev/api/health"), {
      env: {}
    });
    const body = await health.json();
    assert.equal(body.opslag, "geheugen");
    assert.equal(Number.isInteger(body.uptimeSeconden), true);
    assert.equal(body.uptimeSeconden >= 0 && body.uptimeSeconden < 300, true);
  });
});
