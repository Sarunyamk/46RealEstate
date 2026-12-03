import { createHash, randomBytes } from "node:crypto";
import type { SessionTokens } from "../interfaces/session-tokens.interface.js";

function digestToken(token: string) {
  return createHash("sha256").update(token, "ascii").digest();
}

export class OpaqueSessionTokens implements SessionTokens {
  issue() {
    const token = randomBytes(32).toString("base64url");
    return { token, digest: digestToken(token) };
  }

  digest(token: string) {
    if (
      token.length !== 43 ||
      !/^[A-Za-z0-9_-]+$/.test(token) ||
      Buffer.from(token, "base64url").toString("base64url") !== token
    ) {
      return undefined;
    }
    return digestToken(token);
  }
}
