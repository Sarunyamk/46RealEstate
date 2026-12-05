import { Injectable } from "@nestjs/common";
import { KeyedRequestLimit } from "#api/platform/http/keyed-request-limit";
import { normalizeInternalEmail } from "#api/platform/identity/internal-email";
import { LOGIN_ATTEMPT_LIMITS } from "./auth.constants.js";

@Injectable()
export class AuthLoginLimit {
  private readonly limit = new KeyedRequestLimit(LOGIN_ATTEMPT_LIMITS);

  run<T>(email: string, login: () => Promise<T>): Promise<T> {
    return this.limit.run(normalizeInternalEmail(email), login);
  }
}
