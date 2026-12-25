export const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' https://cdn.jsdelivr.net 'sha256-+S5cjrE2kA9WKYoBqOcm8PSjn1mZpTjpO5Uc7USBpj0='; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
  "Cross-Origin-Opener-Policy": "same-origin",
  "X-Permitted-Cross-Domain-Policies": "none"
};

export function applySecurityHeaders(headers = {}) {
  return { ...SECURITY_HEADERS, ...headers };
}

const CHECKS = [
  {
    id: "csp",
    header: "content-security-policy",
    gewicht: 20,
    titel: "Content-Security-Policy",
    advies: "Zet een Content-Security-Policy die scripts beperkt tot bekende bronnen."
  },
  {
    id: "nosniff",
    header: "x-content-type-options",
    gewicht: 12,
    titel: "X-Content-Type-Options",
    advies: "Zet X-Content-Type-Options op nosniff."
  },
  {
    id: "frame",
    header: "x-frame-options",
    gewicht: 12,
    titel: "X-Frame-Options",
    advies: "Zet X-Frame-Options op DENY of SAMEORIGIN, of gebruik frame-ancestors in CSP."
  },
  {
    id: "referrer",
    header: "referrer-policy",
    gewicht: 10,
    titel: "Referrer-Policy",
    advies: "Zet Referrer-Policy bijvoorbeeld op strict-origin-when-cross-origin."
  },
  {
    id: "permissions",
    header: "permissions-policy",
    gewicht: 10,
    titel: "Permissions-Policy",
    advies: "Beperk camera, microfoon, locatie en andere browserfuncties met Permissions-Policy."
  },
  {
    id: "hsts",
    header: "strict-transport-security",
    gewicht: 14,
    titel: "Strict-Transport-Security",
    advies: "Zet HSTS met een ruime max-age zodra de site alleen via HTTPS draait."
  },
  {
    id: "coop",
    header: "cross-origin-opener-policy",
    gewicht: 8,
    titel: "Cross-Origin-Opener-Policy",
    advies: "Zet Cross-Origin-Opener-Policy op same-origin."
  },
  {
    id: "cache",
    header: "cache-control",
    gewicht: 6,
    titel: "Cache-Control",
    advies: "Zet Cache-Control op no-store voor API-antwoorden met statusgegevens."
  }
];

function normalizeHeaderMap(input) {
  const out = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return out;
  for (const [key, value] of Object.entries(input)) {
    if (typeof key !== "string") continue;
    const name = key.trim().toLowerCase();
    if (!name) continue;
    out[name] = Array.isArray(value) ? value.join(", ") : String(value ?? "");
  }
  return out;
}

export function parseHeaderInput(raw) {
  if (raw == null) return { ok: false, error: "Geen headers aangeleverd." };
  if (typeof raw === "object" && !Array.isArray(raw)) {
    if (raw.headers && typeof raw.headers === "object") {
      return { ok: true, headers: normalizeHeaderMap(raw.headers) };
    }
    return { ok: true, headers: normalizeHeaderMap(raw) };
  }
  if (typeof raw !== "string") {
    return { ok: false, error: "Headers moeten JSON of tekst zijn." };
  }
  const text = raw.trim();
  if (!text) return { ok: false, error: "Lege headertekst." };
  if (text.startsWith("{")) {
    try {
      return parseHeaderInput(JSON.parse(text));
    } catch {
      return { ok: false, error: "JSON-headers konden niet worden gelezen." };
    }
  }
  const headers = {};
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || /^HTTP\//i.test(trimmed)) continue;
    const idx = trimmed.indexOf(":");
    if (idx <= 0) continue;
    headers[trimmed.slice(0, idx).trim().toLowerCase()] = trimmed.slice(idx + 1).trim();
  }
  if (!Object.keys(headers).length) {
    return { ok: false, error: "Geen geldige headeregels gevonden." };
  }
  return { ok: true, headers };
}

function scoreValue(check, value) {
  if (!value) return { aanwezig: false, punten: 0, status: "ontbreekt" };
  const v = value.toLowerCase();
  if (check.id === "nosniff" && !v.includes("nosniff")) {
    return { aanwezig: true, punten: Math.round(check.gewicht * 0.3), status: "zwak" };
  }
  if (check.id === "frame" && !(v.includes("deny") || v.includes("sameorigin"))) {
    return { aanwezig: true, punten: Math.round(check.gewicht * 0.3), status: "zwak" };
  }
  if (check.id === "csp" && (v.includes("unsafe-eval") || v.includes("*"))) {
    return { aanwezig: true, punten: Math.round(check.gewicht * 0.45), status: "zwak" };
  }
  if (check.id === "hsts" && !/max-age=\d+/.test(v)) {
    return { aanwezig: true, punten: Math.round(check.gewicht * 0.4), status: "zwak" };
  }
  return { aanwezig: true, punten: check.gewicht, status: "goed" };
}

export function analyzeSecurityHeaders(raw) {
  const parsed = parseHeaderInput(raw);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }
  const headers = parsed.headers;
  const bevindingen = [];
  let score = 0;
  const max = CHECKS.reduce((sum, c) => sum + c.gewicht, 0);

  for (const check of CHECKS) {
    const result = scoreValue(check, headers[check.header]);
    score += result.punten;
    bevindingen.push({
      id: check.id,
      header: check.titel,
      status: result.status,
      punten: result.punten,
      max: check.gewicht,
      advies: result.status === "goed" ? "Aanwezig en bruikbaar." : check.advies
    });
  }

  const percentage = Math.round((score / max) * 100);
  let oordeel = "onvoldoende";
  if (percentage >= 85) oordeel = "sterk";
  else if (percentage >= 65) oordeel = "redelijk";
  else if (percentage >= 40) oordeel = "matig";

  const aanbevelingen = bevindingen
    .filter((b) => b.status !== "goed")
    .map((b) => b.advies);

  return {
    ok: true,
    taal: "nl",
    score: percentage,
    punten: score,
    max,
    oordeel,
    samenvatting: `Beveiligingsheaders scoren ${percentage}/100 (${oordeel}). Dit is een lokale analyse van de aangeleverde headers, geen externe scan.`,
    bevindingen,
    aanbevelingen,
    gecontroleerd: Object.keys(headers).length
  };
}
