import { createHash, randomBytes } from "node:crypto";
import type { InvitationTokens } from "../interfaces/invitation-tokens.interface.js";
import { INVITATION_TOKEN_BYTES } from "../user.constants.js";

const tokenLength = Math.ceil((INVITATION_TOKEN_BYTES * 8) / 6);
const tokenPattern = new RegExp(`^[A-Za-z0-9_-]{${tokenLength}}$`);

function digestToken(token: string) {
  return createHash("sha256").update(token, "ascii").digest();
}

export class OpaqueInvitationTokens implements InvitationTokens {
  issue() {
    const token = randomBytes(INVITATION_TOKEN_BYTES).toString("base64url");
    return { token, digest: digestToken(token) };
  }

  digest(token: string) {
    if (!tokenPattern.test(token)) return undefined;
    if (Buffer.from(token, "base64url").toString("base64url") !== token) return undefined;
    return digestToken(token);
  }
}
