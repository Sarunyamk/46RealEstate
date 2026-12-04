import { createHash } from "node:crypto";
import type { InvitationTokens } from "../interfaces/invitation-tokens.interface.js";

export class OpaqueInvitationTokens implements InvitationTokens {
  digest(token: string) {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return undefined;
    if (Buffer.from(token, "base64url").toString("base64url") !== token) return undefined;
    return createHash("sha256").update(token, "ascii").digest();
  }
}
