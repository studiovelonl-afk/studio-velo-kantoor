import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { onRequest as onApiPath } from "../functions/api/[[path]].js";
import { onRequest as onApiIndex } from "../functions/api/index.js";
import worker from "../src/worker.mjs";
import { handleEdgeRequest } from "../src/edge-api.mjs";

const root = resolve(new URL("..", import.meta.url).pathname);

function req(path, init) {
  return new Request("https://studio-velo-kantoor.pages.dev" + path, init);
}

describe("Cloudflare Pages and Workers", () => {
  it("ships Pages Functions, wrangler config and _headers", () => {
    for (const file of [
      "functions/api/index.js",
      "functions/api/[[path]].js",
      "src/worker.mjs",
      "src/edge-api.mjs",
      "wrangler.toml",
      "public/_headers",
      "public/_routes.json"
    ]) {
      assert.equal(existsSync(resolve(root, file)), true, file);
    }
    const wrangler = readFileSync(resolve(root, "wrangler.toml"), "utf8");
    assert.match(wrangler, /pages_build_output_dir = "\.\/public"/);
    assert.match(wrangler, /main = "src\/worker.mjs"/);
    assert.match(wrangler, /binding = "DB"/);
    assert.match(wrangler, /database_name = "studio-velo-db"/);
    assert.match(wrangler, /database_id = "2ce10806-3c30-4cc6-a0a7-972d3777092e"/);
    assert.equal(existsSync(resolve(root, "migrations/0001_init.sql")), true);
    const headers = readFileSync(resolve(root, "public/_headers"), "utf8");
    assert.match(headers, /X-Content-Type-Options: nosniff/);
    assert.match(headers, /Content-Security-Policy:/);
    assert.match(headers, /X-Frame-Options: DENY/);
  });

  it("Pages Function serves health, office state and security headers", async () => {
    const health = await onApiPath({ request: req("/api/health") });
    assert.equal(health.status, 200);
    assert.equal(health.headers.get("X-Frame-Options"), "DENY");
    const body = await health.json();
    assert.equal(body.ok, true);
    assert.equal(body.omzet, "€0");
    assert.equal(body.opslag, "geheugen");
    assert.equal(body.uptimeSeconden >= 0 && body.uptimeSeconden < 300, true);
    assert.equal(JSON.stringify(body).includes("VELO_ENV_KEY"), false);

    const index = await onApiIndex({ request: req("/api") });
    assert.equal(index.status, 200);

    const state = await handleEdgeRequest(req("/api/office/state"));
    const office = await state.json();
    assert.equal(office.cijfers.omzet.weergave, "€0");
    assert.equal(office.cijfers.klanten, 0);
  });

  it("Pages Function creates tasks and rejects bad input", async () => {
    const created = await onApiPath({
      request: req("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ titel: "Cloudflare taak nalopen", afdeling: "backend-qa" })
      })
    });
    assert.equal(created.status, 201);
    const task = (await created.json()).taak;
    assert.equal(task.status, "open");

    const bad = await onApiPath({
      request: req("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ titel: "x", afdeling: "websites" })
      })
    });
    assert.equal(bad.status, 400);

    const missing = await onApiPath({ request: req("/api/bestaat-niet") });
    assert.equal(missing.status, 404);

    const method = await onApiPath({ request: req("/api/health", { method: "POST", body: "{}" }) });
    assert.equal(method.status, 405);
  });

  it("Worker entrypoint routes /api and leaves other paths alone", async () => {
    const health = await worker.fetch(req("/api/health"), {});
    assert.equal(health.status, 200);
    assert.equal((await health.json()).service, "studio-velo-kantoor");

    const assets = {
      ASSETS: {
        fetch: async () => new Response("static-ok", { status: 200, headers: { "Content-Type": "text/plain" } })
      }
    };
    const page = await worker.fetch(req("/"), assets);
    assert.equal(page.status, 200);
    assert.equal(await page.text(), "static-ok");
    assert.equal(page.headers.get("X-Content-Type-Options"), "nosniff");
  });
});
