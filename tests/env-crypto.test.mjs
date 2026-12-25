import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  decryptEnv,
  encodeKey,
  encryptEnv,
  generateKey,
  parseEnvelope,
  serializeEnvelope
} from "../src/crypto/env-crypto.mjs";
import { loadEncryptedEnv } from "../src/env-loader.mjs";

describe(".env encryption", () => {
  it("round-trips plaintext with AES-256-GCM", () => {
    const key = encodeKey(generateKey());
    const plain = "STUDIO_NAME=Studio Velo\nDEMO_TOKEN=placeholder-not-real\n";
    const envelope = encryptEnv(plain, key);
    assert.equal(envelope.alg, "aes-256-gcm");
    const back = decryptEnv(serializeEnvelope(envelope), key);
    assert.equal(back, plain);
  });

  it("rejects the wrong key", () => {
    const envelope = encryptEnv("A=1\n", encodeKey(generateKey()));
    assert.throws(() => decryptEnv(envelope, encodeKey(generateKey())), /Ontsleutelen mislukt/);
  });

  it("rejects tampered ciphertext and auth tag", () => {
    const key = encodeKey(generateKey());
    const envelope = encryptEnv("A=1\n", key);
    const badCipher = { ...envelope, ciphertext: Buffer.from("tampered-bytes-here").toString("base64") };
    assert.throws(() => decryptEnv(badCipher, key), /Ontsleutelen mislukt/);
    const tag = Buffer.from(envelope.tag, "base64");
    tag[0] = tag[0] ^ 0xff;
    const badTag = { ...envelope, tag: tag.toString("base64") };
    assert.throws(() => decryptEnv(badTag, key), /Ontsleutelen mislukt/);
  });

  it("loads .env.enc at runtime and falls back without a key", () => {
    const dir = mkdtempSync(join(tmpdir(), "velo-env-"));
    const key = encodeKey(generateKey());
    const encPath = join(dir, ".env.enc");
    writeFileSync(encPath, serializeEnvelope(encryptEnv("VELO_TEST_FLAG=geladen\n", key)));

    const previous = process.env.VELO_TEST_FLAG;
    delete process.env.VELO_TEST_FLAG;
    const loaded = loadEncryptedEnv({ encPath, key });
    assert.equal(loaded.encryptedConfigLoaded, true);
    assert.equal(process.env.VELO_TEST_FLAG, "geladen");

    delete process.env.VELO_TEST_FLAG;
    const skipped = loadEncryptedEnv({ encPath, key: "", keyfile: join(dir, "missing.key") });
    assert.equal(skipped.encryptedConfigLoaded, false);
    assert.equal(process.env.VELO_TEST_FLAG, undefined);

    if (previous == null) delete process.env.VELO_TEST_FLAG;
    else process.env.VELO_TEST_FLAG = previous;
  });

  it("parses the committed demo envelope format", () => {
    const raw = readFileSync(new URL("../.env.enc.example", import.meta.url), "utf8");
    const envelope = parseEnvelope(raw);
    assert.equal(envelope.magic, "VELOENC");
  });
});
