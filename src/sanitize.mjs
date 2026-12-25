const HTML = /<\/?[^>]+>/g;
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function sanitizeText(value, max = 140) {
  if (value == null) return "";
  return String(value)
    .replace(HTML, "")
    .replace(CONTROL, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function parseJsonBody(raw, maxBytes = 32_768) {
  if (raw == null || raw === "") {
    return { ok: false, error: "Lege body." };
  }
  const text = typeof raw === "string" ? raw : Buffer.from(raw).toString("utf8");
  if (Buffer.byteLength(text, "utf8") > maxBytes) {
    return { ok: false, error: "Body is te groot." };
  }
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, error: "Body is geen geldige JSON." };
  }
}
