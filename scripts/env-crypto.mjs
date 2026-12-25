#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  decryptEnv,
  encodeKey,
  encryptEnv,
  envKeyNames,
  generateKey,
  parseEnvelope,
  serializeEnvelope
} from "../src/crypto/env-crypto.mjs";

const [, , command, ...args] = process.argv;

function flag(name, fallback = "") {
  const idx = args.indexOf(name);
  if (idx >= 0 && args[idx + 1]) return args[idx + 1];
  return fallback;
}

function readKey() {
  const explicit = flag("--key") || process.env.VELO_ENV_KEY || "";
  if (explicit) return explicit.trim();
  const keyfile = resolve(flag("--keyfile", process.env.VELO_ENV_KEYFILE || ".velo-env.key"));
  if (existsSync(keyfile)) return readFileSync(keyfile, "utf8").trim();
  throw new Error("Geen sleutel. Zet VELO_ENV_KEY, --key of een .velo-env.key bestand.");
}

function usage() {
  console.log(`Studio Velo .env-encryptie (AES-256-GCM)

  npm run env:keygen
  npm run env:encrypt -- --in .env --out .env.enc
  npm run env:decrypt -- --in .env.enc --out .env
  npm run env:verify -- --in .env.enc

Sleutel: VELO_ENV_KEY, --key of .velo-env.key
Nooit echte geheimen of sleutels committen.`);
}

try {
  if (!command || command === "help" || command === "--help") {
    usage();
    process.exit(0);
  }

  if (command === "keygen") {
    const out = resolve(flag("--out", ".velo-env.key"));
    const key = encodeKey(generateKey());
    writeFileSync(out, key + "\n", { mode: 0o600 });
    console.log("Nieuwe sleutel geschreven naar", out);
    console.log("Bewaar dit bestand buiten git. Zet dezelfde waarde als VELO_ENV_KEY op de server.");
    process.exit(0);
  }

  if (command === "encrypt") {
    const input = resolve(flag("--in", ".env"));
    const output = resolve(flag("--out", ".env.enc"));
    if (!existsSync(input)) throw new Error("Invoerbestand ontbreekt: " + input);
    const envelope = encryptEnv(readFileSync(input, "utf8"), readKey());
    writeFileSync(output, serializeEnvelope(envelope), { mode: 0o600 });
    console.log("Versleuteld naar", output);
    process.exit(0);
  }

  if (command === "decrypt") {
    const input = resolve(flag("--in", ".env.enc"));
    const output = flag("--out", "");
    if (!existsSync(input)) throw new Error("Versleuteld bestand ontbreekt: " + input);
    const plain = decryptEnv(readFileSync(input, "utf8"), readKey());
    if (output) {
      writeFileSync(resolve(output), plain, { mode: 0o600 });
      console.log("Ontsleuteld naar", resolve(output));
    } else {
      process.stdout.write(plain.endsWith("\n") ? plain : plain + "\n");
    }
    process.exit(0);
  }

  if (command === "verify") {
    const input = resolve(flag("--in", existsSync(".env.enc") ? ".env.enc" : ".env.enc.example"));
    if (!existsSync(input)) throw new Error("Bestand ontbreekt: " + input);
    const raw = readFileSync(input, "utf8");
    parseEnvelope(raw);
    const plain = decryptEnv(raw, readKey());
    const names = envKeyNames(plain);
    console.log("Envelop geldig:", input);
    console.log("Aantal sleutels:", names.length);
    console.log("Namen:", names.join(", ") || "(geen)");
    process.exit(0);
  }

  usage();
  process.exit(1);
} catch (err) {
  console.error(err.message || err);
  process.exit(1);
}
