import { Injectable } from "@nestjs/common";
import { KeyedRequestLimit } from "#api/platform/http/keyed-request-limit";
import { normalizeInternalEmail } from "#api/platform/identity/internal-email";
import { ACCOUNT_LINK_ATTEMPT_LIMITS } from "./user.constants.js";

@Injectable()
export class UserPasswordResetLimit {
  private readonly requestLimit = new KeyedRequestLimit(ACCOUNT_LINK_ATTEMPT_LIMITS);
  private readonly redemptionLimit = new KeyedRequestLimit(ACCOUNT_LINK_ATTEMPT_LIMITS);

  request<T>(email: string, action: () => Promise<T>): Promise<T> {
    return this.requestLimit.run(normalizeInternalEmail(email), action);
  }

  redeem<T>(token: string, action: () => Promise<T>): Promise<T> {
    return this.redemptionLimit.run(token, action);
  }
}
