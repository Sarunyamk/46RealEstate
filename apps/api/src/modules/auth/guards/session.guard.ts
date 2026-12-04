import { Injectable, UnauthorizedException } from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { IncomingMessage } from "node:http";
import { SESSION_TOKEN_PATTERN } from "../auth.constants.js";
import { AuthService } from "../auth.service.js";
import { PUBLIC_ROUTE } from "../decorators/public.decorator.js";

export function readSessionBearer(authorization?: string) {
  const token = /^Bearer ([^\s]+)$/i.exec(authorization ?? "")?.[1];
  return token && SESSION_TOKEN_PATTERN.test(token) ? token : undefined;
}

export type SessionRequest = IncomingMessage & {
  session: { id: string; userId: string; token: string; expiresAt: Date };
};

export type CurrentSessionData = SessionRequest["session"];

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext) {
    if (this.reflector.get<boolean>(PUBLIC_ROUTE, context.getHandler())) return true;
    const request = context.switchToHttp().getRequest<SessionRequest>();
    const token = readSessionBearer(request.headers.authorization);
    if (!token) throw new UnauthorizedException();
    const session = await this.auth.getSession(token);
    if (!session) throw new UnauthorizedException();
    request.session = { ...session, token };
    return true;
  }
}
