import { HttpException, HttpStatus, Injectable } from "@nestjs/common";
import { createHash } from "node:crypto";
import { LOGIN_ATTEMPT_LIMITS } from "./auth.constants.js";
import { normalizeInternalEmail } from "#api/platform/identity/internal-email";

@Injectable()
export class AuthLoginLimit {
  private windowEndsAt = 0;
  private attempts = 0;
  private inFlight = 0;
  private readonly accountAttempts = new Map<string, number>();

  async run<T>(email: string, login: () => Promise<T>): Promise<T> {
    const now = Date.now();
    if (now >= this.windowEndsAt) {
      this.windowEndsAt = now + LOGIN_ATTEMPT_LIMITS.windowMs;
      this.attempts = 0;
      this.accountAttempts.clear();
    }

    const accountKey = createHash("sha256").update(normalizeInternalEmail(email)).digest("hex");
    const accountAttempts = this.accountAttempts.get(accountKey) ?? 0;
    if (
      accountAttempts >= LOGIN_ATTEMPT_LIMITS.perAccount ||
      this.attempts >= LOGIN_ATTEMPT_LIMITS.perProcess ||
      this.inFlight >= LOGIN_ATTEMPT_LIMITS.concurrent
    ) {
      throw new HttpException("Too many sign-in requests", HttpStatus.TOO_MANY_REQUESTS);
    }

    this.accountAttempts.set(accountKey, accountAttempts + 1);
    this.attempts += 1;
    this.inFlight += 1;
    try {
      return await login();
    } finally {
      this.inFlight -= 1;
    }
  }
}
