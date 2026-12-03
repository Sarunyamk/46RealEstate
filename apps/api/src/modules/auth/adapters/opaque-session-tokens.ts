import { createHash, randomBytes } from "node:crypto";
import { SESSION_TOKEN_BYTES, SESSION_TOKEN_PATTERN } from "../auth.constants.js";
import type { SessionTokens } from "../interfaces/session-tokens.interface.js";

function digestToken(token: string) {
  return createHash("sha256").update(token, "ascii").digest();
}

export class OpaqueSessionTokens implements SessionTokens {
  issue() {
    const token = randomBytes(SESSION_TOKEN_BYTES).toString("base64url");
    return { token, digest: digestToken(token) };
  }

  digest(token: string) {
    if (
      !SESSION_TOKEN_PATTERN.test(token) ||
      Buffer.from(token, "base64url").toString("base64url") !== token
    ) {
      return undefined;
    }
    return digestToken(token);
  }
}
