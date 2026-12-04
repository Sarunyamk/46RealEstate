import { createHash, randomBytes } from "node:crypto";
import type { AccountLinkTokens } from "../interfaces/account-link-tokens.interface.js";
import { ACCOUNT_LINK_TOKEN_BYTES } from "../user.constants.js";

const tokenLength = Math.ceil((ACCOUNT_LINK_TOKEN_BYTES * 8) / 6);
const tokenPattern = new RegExp(`^[A-Za-z0-9_-]{${tokenLength}}$`);

function digestToken(token: string) {
  return createHash("sha256").update(token, "ascii").digest();
}

export class OpaqueAccountLinkTokens implements AccountLinkTokens {
  issue() {
    const token = randomBytes(ACCOUNT_LINK_TOKEN_BYTES).toString("base64url");
    return { token, digest: digestToken(token) };
  }

  digest(token: string) {
    if (!tokenPattern.test(token)) return undefined;
    if (Buffer.from(token, "base64url").toString("base64url") !== token) return undefined;
    return digestToken(token);
  }
}
