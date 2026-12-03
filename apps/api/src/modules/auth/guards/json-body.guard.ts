import { Injectable, UnsupportedMediaTypeException } from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";

@Injectable()
export class JsonBodyGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context
      .switchToHttp()
      .getRequest<{ is(type: string): string | false | null }>();
    if (!request.is("application/json")) throw new UnsupportedMediaTypeException();
    return true;
  }
}
