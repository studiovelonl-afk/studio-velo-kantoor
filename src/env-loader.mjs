import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { decryptEnv, parseEnvText, parseKey } from "./crypto/env-crypto.mjs";

const DEFAULT_KEYFILE = ".velo-env.key";

function readKeyMaterial(options = {}) {
  if (options.key) return String(options.key).trim();
  if (process.env.VELO_ENV_KEY) return String(process.env.VELO_ENV_KEY).trim();
  const keyfile = resolve(options.keyfile || process.env.VELO_ENV_KEYFILE || DEFAULT_KEYFILE);
  if (existsSync(keyfile)) {
    return readFileSync(keyfile, "utf8").trim();
  }
  return "";
}

export function loadEncryptedEnv(options = {}) {
  const encPath = resolve(options.encPath || process.env.VELO_ENV_ENC || ".env.enc");
  const result = {
    encryptedConfigLoaded: false,
    source: "process.env",
    names: [],
    path: encPath
  };

  if (!existsSync(encPath)) {
    return result;
  }

  const keyMaterial = readKeyMaterial(options);
  if (!keyMaterial) {
    result.source = "process.env";
    result.reason = "versleuteld bestand aanwezig, geen sleutel";
    return result;
  }

  parseKey(keyMaterial);
  const envelope = readFileSync(encPath, "utf8");
  const plaintext = decryptEnv(envelope, keyMaterial);
  const parsed = parseEnvText(plaintext);
  const names = [];
  for (const [name, value] of Object.entries(parsed)) {
    if (process.env[name] == null || process.env[name] === "") {
      process.env[name] = value;
    }
    names.push(name);
  }
  result.encryptedConfigLoaded = true;
  result.source = "encrypted";
  result.names = names;
  return result;
}

export function envStatus(loadResult) {
  return {
    encryptedConfigLoaded: Boolean(loadResult?.encryptedConfigLoaded),
    source: loadResult?.source || "process.env"
  };
}
