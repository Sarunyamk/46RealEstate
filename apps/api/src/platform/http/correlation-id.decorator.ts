import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { ServerResponse } from "node:http";

export const CorrelationId = createParamDecorator((_data: unknown, context: ExecutionContext) =>
  String(context.switchToHttp().getResponse<ServerResponse>().getHeader("x-correlation-id")),
);
