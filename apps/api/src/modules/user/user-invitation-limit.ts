import { Injectable } from "@nestjs/common";
import { KeyedRequestLimit } from "#api/platform/http/keyed-request-limit";
import { INVITATION_ATTEMPT_LIMITS } from "./user.constants.js";

@Injectable()
export class UserInvitationLimit {
  private readonly limit = new KeyedRequestLimit(INVITATION_ATTEMPT_LIMITS);

  run<T>(token: string, accept: () => Promise<T>): Promise<T> {
    return this.limit.run(token, accept);
  }
}
