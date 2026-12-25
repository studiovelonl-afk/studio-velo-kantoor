import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(new URL("..", import.meta.url).pathname);

function read(rel) {
  return readFileSync(resolve(root, rel), "utf8");
}

describe("static frontend and launch integrity", () => {
  it("ships the public office files", () => {
    for (const file of [
      "public/index.html",
      "public/css/office.css",
      "public/js/office.js",
      "public/js/tasks-panel.js",
      "public/js/api.js",
      "public/js/fallback-catalog.js",
      "netlify.toml",
      "netlify/functions/api.mjs",
      "server.mjs",
      "wrangler.toml",
      "public/_headers",
      "functions/api/[[path]].js"
    ]) {
      assert.equal(existsSync(resolve(root, file)), true, file);
    }
  });

  it("keeps revenue at €0 and lists the real departments", () => {
    const html = read("public/index.html");
    const office = read("public/js/office.js");
    assert.match(html, /€0/);
    assert.match(html, /Niets wordt verstuurd/);
    assert.equal(/\sstyle=/.test(html), false);
    for (const name of ["Websites", "SnelScan", "Beveiliging", "Backend QA", "Legacy", "Leadgeneratie", "Directie"]) {
      assert.match(office, new RegExp(name));
    }
    assert.match(office, /Pagina €349/);
    assert.match(office, /Plus €549/);
    assert.match(office, /€29\/mnd/);
    assert.match(office, /€695/);
    assert.equal(/testimonial|5 sterren|omzet €[1-9]/i.test(html + office), false);
  });

  it("exposes the five verified PayPal package links", () => {
    const catalog = read("src/catalog.mjs");
    const fallback = read("public/js/fallback-catalog.js");
    const panel = read("public/js/tasks-panel.js");
    const links = [
      "https://www.paypal.com/ncp/payment/PLB-AFD5DCCXFW7V",
      "https://www.paypal.com/ncp/payment/9WN28VY66UVGW",
      "https://www.paypal.com/ncp/payment/9KE9HH6LLW7J6",
      "https://www.paypal.com/ncp/payment/8FZPN9YS7XMP4",
      "https://www.paypal.com/ncp/payment/DWTMNGSXNK5UW"
    ];
    for (const href of links) {
      assert.equal(catalog.includes(href), true, href);
      assert.equal(fallback.includes(href), true, href);
    }
    assert.match(panel, /Direct bestellen/);
    assert.match(panel, /setAttribute\("target", "_blank"\)/);
    assert.match(panel, /setAttribute\("rel", "noopener noreferrer"\)/);
    assert.match(panel, /paypalUrl/);
  });

  it("configures Netlify redirects and security headers", () => {
    const toml = read("netlify.toml");
    assert.match(toml, /publish = "public"/);
    assert.match(toml, /\/api\/\*/);
    assert.match(toml, /\/\.netlify\/functions\/api\/:splat/);
    assert.match(toml, /X-Content-Type-Options/);
    assert.match(toml, /Content-Security-Policy/);
    assert.match(toml, /X-Frame-Options/);
  });

  it("blocks plaintext secrets in gitignore and documents placeholders only", () => {
    const ignore = read(".gitignore");
    for (const rule of [".env", ".env.local", ".env.*.local", "*.key"]) {
      assert.equal(ignore.includes(rule), true, rule);
    }
    const example = read(".env.example");
    assert.match(example, /VELO_ENV_KEY=/);
    assert.equal(/sk_live|BEGIN PRIVATE KEY|password=secret/i.test(example), false);
  });
});
