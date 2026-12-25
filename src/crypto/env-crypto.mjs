import { createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from "node:crypto";

export const MAGIC = "VELOENC";
export const VERSION = 1;
export const ALG = "aes-256-gcm";
export const KEY_BYTES = 32;
export const IV_BYTES = 12;
export const TAG_BYTES = 16;

export function generateKey() {
  return randomBytes(KEY_BYTES);
}

export function encodeKey(buf) {
  return Buffer.from(buf).toString("hex");
}

export function parseKey(input) {
  if (Buffer.isBuffer(input)) {
    if (input.length !== KEY_BYTES) {
      throw new Error("VELO_ENV_KEY moet 32 bytes zijn.");
    }
    return input;
  }
  if (typeof input !== "string" || !input.trim()) {
    throw new Error("Geen encryptiesleutel aangeleverd.");
  }
  const raw = input.trim();
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }
  try {
    const b64 = Buffer.from(raw, "base64");
    if (b64.length === KEY_BYTES) return b64;
  } catch {
    // fall through
  }
  throw new Error("VELO_ENV_KEY moet 64 hex-tekens of 32-byte base64 zijn.");
}

export function keysEqual(a, b) {
  const left = parseKey(a);
  const right = parseKey(b);
  return timingSafeEqual(left, right);
}

export function encryptEnv(plaintext, keyInput) {
  const key = parseKey(keyInput);
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALG, key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(String(plaintext), "utf8"),
    cipher.final()
  ]);
  const tag = cipher.getAuthTag();
  return {
    magic: MAGIC,
    v: VERSION,
    alg: ALG,
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    ciphertext: ciphertext.toString("base64")
  };
}

export function serializeEnvelope(envelope) {
  return JSON.stringify(envelope, null, 2) + "\n";
}

export function parseEnvelope(raw) {
  let data = raw;
  if (Buffer.isBuffer(raw)) data = raw.toString("utf8");
  if (typeof data === "string") {
    try {
      data = JSON.parse(data);
    } catch {
      throw new Error("Versleuteld bestand is geen geldige VELOENC-envelop.");
    }
  }
  if (!data || typeof data !== "object") {
    throw new Error("Versleuteld bestand is geen geldige VELOENC-envelop.");
  }
  if (data.magic !== MAGIC || data.v !== VERSION || data.alg !== ALG) {
    throw new Error("Onbekend of niet-ondersteund encryptieformaat.");
  }
  if (!data.iv || !data.tag || !data.ciphertext) {
    throw new Error("Envelop mist iv, tag of ciphertext.");
  }
  return data;
}

export function decryptEnv(envelopeInput, keyInput) {
  const envelope = parseEnvelope(envelopeInput);
  const key = parseKey(keyInput);
  const iv = Buffer.from(envelope.iv, "base64");
  const tag = Buffer.from(envelope.tag, "base64");
  const ciphertext = Buffer.from(envelope.ciphertext, "base64");
  if (iv.length !== IV_BYTES) throw new Error("Ongeldige IV.");
  if (tag.length !== TAG_BYTES) throw new Error("Ongeldige authenticatietag.");
  try {
    const decipher = createDecipheriv(ALG, key, iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return plain.toString("utf8");
  } catch {
    throw new Error("Ontsleutelen mislukt: verkeerde sleutel of beschadigde data.");
  }
}

export function parseEnvText(text) {
  const env = {};
  for (const line of String(text).split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx <= 0) continue;
    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1);
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

export function envKeyNames(text) {
  return Object.keys(parseEnvText(text));
}
