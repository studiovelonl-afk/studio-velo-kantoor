import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { SECURITY_HEADERS } from "../src/security-headers.mjs";
import { PACKAGES } from "../src/catalog.mjs";
import { handler as netlifyHandler } from "../netlify/functions/api.mjs";
import { call, makeApi, parse } from "./helpers.mjs";

function assertSecurity(headers) {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    assert.equal(headers[key], value, key);
  }
}

describe("backend API", () => {
  it("GET /api/health returns status without secrets", async () => {
    const { handle } = makeApi({ envState: { encryptedConfigLoaded: true, source: "encrypted" } });
    const res = await call(handle, "GET", "/api/health");
    const body = parse(res);
    assert.equal(res.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.status, "ok");
    assert.equal(body.versie, "2.0.0");
    assert.equal(typeof body.uptimeSeconden, "number");
    assert.equal(body.uptimeSeconden >= 0 && body.uptimeSeconden < 300, true);
    assert.equal(body.opslag, "geheugen");
    assert.equal(body.omgeving.encryptedConfigLoaded, true);
    assert.equal(body.omzet, "€0");
    assert.equal(JSON.stringify(body).includes("VELO_ENV_KEY"), false);
    assertSecurity(res.headers);
  });

  it("GET /api/office/state returns truthful catalog and zero revenue", async () => {
    const { handle } = makeApi();
    const body = parse(await call(handle, "GET", "/api/office/state"));
    assert.equal(body.cijfers.omzet.weergave, "€0");
    assert.equal(body.cijfers.leads, 0);
    assert.equal(body.cijfers.klanten, 0);
    assert.equal(body.afdelingen.length, 7);
    const prices = Object.fromEntries(PACKAGES.map((p) => [p.id, p.weergave]));
    assert.equal(prices.pagina, "€349");
    assert.equal(prices.plus, "€549");
    assert.equal(prices.onderhoud, "€29/mnd");
    assert.equal(prices.snelscan, "€29");
    assert.equal(prices["hardening-basis"], "€349");
    assert.equal(prices["backend-test"], "€695");
    assert.equal(prices.legacy, "op offerte");
    assert.ok(body.taken.totaal >= 7);
  });

  it("lists, creates, reads and patches tasks", async () => {
    const { handle } = makeApi();
    const listed = parse(await call(handle, "GET", "/api/tasks"));
    assert.ok(listed.taken.length >= 7);

    const createdRes = await call(handle, "POST", "/api/tasks", {
      titel: "Lokale headercheck nalopen",
      afdeling: "beveiliging"
    });
    assert.equal(createdRes.status, 201);
    const created = parse(createdRes).taak;
    assert.equal(created.status, "open");

    const one = parse(await call(handle, "GET", "/api/tasks/" + created.id));
    assert.equal(one.taak.titel, "Lokale headercheck nalopen");

    const patched = parse(await call(handle, "PATCH", "/api/tasks/" + created.id, { status: "bezig" }));
    assert.equal(patched.taak.status, "bezig");
  });

  it("rejects invalid task input and sanitizes HTML", async () => {
    const { handle } = makeApi();
    const empty = await call(handle, "POST", "/api/tasks", { titel: "x", afdeling: "websites" });
    assert.equal(empty.status, 400);

    const badDept = await call(handle, "POST", "/api/tasks", { titel: "Geldige titel", afdeling: "hackers" });
    assert.equal(badDept.status, 400);

    const badJson = await call(handle, "POST", "/api/tasks", "{nee");
    assert.equal(badJson.status, 400);

    const dirty = parse(await call(handle, "POST", "/api/tasks", {
      titel: "<script>alert(1)</script> Schone titel",
      afdeling: "websites"
    }));
    assert.equal(dirty.taak.titel.includes("<"), false);
    assert.match(dirty.taak.titel, /Schone titel/);
  });

  it("returns 404 and 405 where appropriate", async () => {
    const { handle } = makeApi();
    assert.equal((await call(handle, "GET", "/api/bestaat-niet")).status, 404);
    assert.equal((await call(handle, "GET", "/api/tasks/ontbreekt")).status, 404);
    const postHealth = await call(handle, "POST", "/api/health", {});
    assert.equal(postHealth.status, 405);
    assert.equal(postHealth.headers.Allow.includes("GET"), true);
    const getHeaders = await call(handle, "GET", "/api/security/headers-check");
    assert.equal(getHeaders.status, 405);
  });

  it("scores security headers locally in Dutch", async () => {
    const { handle } = makeApi();
    const weak = parse(await call(handle, "POST", "/api/security/headers-check", {
      tekst: "Content-Type: text/html"
    }));
    assert.equal(weak.ok, true);
    assert.ok(weak.score < 40);
    assert.match(weak.samenvatting, /lokale analyse/i);

    const strong = parse(await call(handle, "POST", "/api/security/headers-check", {
      headers: {
        "Content-Security-Policy": "default-src 'self'",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Permissions-Policy": "camera=()",
        "Strict-Transport-Security": "max-age=31536000",
        "Cross-Origin-Opener-Policy": "same-origin",
        "Cache-Control": "no-store"
      }
    }));
    assert.equal(strong.score, 100);
    assert.equal(strong.oordeel, "sterk");
  });

  it("normalizes Netlify function paths", async () => {
    const { handle } = makeApi();
    const res = await call(handle, "GET", "/.netlify/functions/api/health");
    assert.equal(res.status, 200);
    assert.equal(parse(res).service, "studio-velo-kantoor");
  });

  it("Netlify handler serves /api/health with security headers", async () => {
    const res = await netlifyHandler({
      httpMethod: "GET",
      path: "/.netlify/functions/api/health",
      headers: {},
      body: ""
    });
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["X-Frame-Options"], "DENY");
    assert.equal(JSON.parse(res.body).ok, true);
  });

  it("local HTTP server exposes /api/health", async () => {
    const { handle } = makeApi();
    const server = createServer(async (req, res) => {
      const result = await handle({ method: req.method, path: req.url, body: "" });
      res.writeHead(result.status, result.headers);
      res.end(result.body);
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/health`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.ok, true);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    await new Promise((resolve) => server.close(resolve));
  });
});
