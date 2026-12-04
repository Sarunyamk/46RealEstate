import { argon2, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type {
  PasswordHasher,
  PasswordVerification,
} from "../interfaces/password-hasher.interface.js";

const derive = promisify(argon2);
const currentMemory = 32 * 1024;
const legacyMemory = 19 * 1024;
const saltLength = 16;
const tagLength = 32;
const dummySalt = randomBytes(saltLength);
const dummyTag = randomBytes(tagLength);
const encoding = /^\$argon2id\$v=19\$m=(\d{5}),t=2,p=1\$([A-Za-z0-9+/]{22})\$([A-Za-z0-9+/]{43})$/;

function toPhcBase64(value: Buffer) {
  return value.toString("base64").replace(/=+$/, "");
}

function derivePassword(password: string, nonce: Buffer, memory: number) {
  return derive("argon2id", {
    message: Buffer.from(password, "utf8"),
    nonce,
    memory,
    passes: 2,
    parallelism: 1,
    tagLength,
  });
}

function readHash(storedHash: string | null) {
  const match = storedHash === null ? null : encoding.exec(storedHash);
  if (!match || match[0] !== storedHash) return null;
  const [, cost, saltValue, tagValue] = match;
  const memory = Number(cost);
  if ((memory !== currentMemory && memory !== legacyMemory) || !saltValue || !tagValue) return null;
  const salt = Buffer.from(saltValue, "base64");
  const tag = Buffer.from(tagValue, "base64");
  if (toPhcBase64(salt) !== saltValue || toPhcBase64(tag) !== tagValue) return null;
  return { salt, tag, memory };
}

export class Argon2idPasswordHasher implements PasswordHasher {
  async hash(password: string): Promise<string> {
    const salt = randomBytes(saltLength);
    const tag = await derivePassword(password, salt, currentMemory);
    return `$argon2id$v=19$m=${currentMemory},t=2,p=1$${toPhcBase64(salt)}$${toPhcBase64(tag)}`;
  }

  async verify(password: string, storedHash: string | null): Promise<PasswordVerification> {
    const parsed = readHash(storedHash);
    // Run a real derivation for unknown accounts and unsupported hashes as well.
    const { salt, tag, memory } = parsed ?? {
      salt: dummySalt,
      tag: dummyTag,
      memory: currentMemory,
    };
    const derived = await derivePassword(password, salt, memory);
    const verified = timingSafeEqual(derived, tag);
    return parsed && verified
      ? { verified: true, needsRehash: memory !== currentMemory }
      : { verified: false };
  }
}
