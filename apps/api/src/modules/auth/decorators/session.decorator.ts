import { createParamDecorator } from "@nestjs/common";
import type { ExecutionContext } from "@nestjs/common";
import { readSessionBearer } from "../guards/session.guard.js";
import type { SessionRequest } from "../guards/session.guard.js";

export const ExistingSessionToken = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    readSessionBearer(context.switchToHttp().getRequest<SessionRequest>().headers.authorization),
);

export const CurrentSession = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<SessionRequest>().session,
);
