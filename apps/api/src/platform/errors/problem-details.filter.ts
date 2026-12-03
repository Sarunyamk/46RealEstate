import { Catch, HttpException, Logger } from "@nestjs/common";
import type { ArgumentsHost, ExceptionFilter } from "@nestjs/common";
import { STATUS_CODES } from "node:http";
import type { ServerResponse } from "node:http";
import { z } from "zod";

export const problemDetailsSchema = z.object({
  type: z.literal("about:blank"),
  title: z.string(),
  status: z.number().int(),
  code: z.string(),
  correlationId: z.uuid(),
});
const codes = new Map([
  [400, "INVALID_REQUEST"],
  [401, "UNAUTHORIZED"],
  [403, "FORBIDDEN"],
  [404, "NOT_FOUND"],
  [409, "CONFLICT"],
  [429, "RATE_LIMITED"],
  [503, "UNAVAILABLE"],
]);

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<ServerResponse>();
    if (response.headersSent) return;
    const status = error instanceof HttpException ? error.getStatus() : 500;
    const correlationId = String(response.getHeader("x-correlation-id"));
    const problem: z.infer<typeof problemDetailsSchema> = {
      type: "about:blank",
      title: STATUS_CODES[status] ?? "Request failed",
      status,
      code: codes.get(status) ?? (status >= 500 ? "INTERNAL_ERROR" : "REQUEST_FAILED"),
      correlationId,
    };
    if (status >= 500) this.logger.warn({ event: "http.failure", status, correlationId });
    response.statusCode = status;
    response.setHeader("content-type", "application/problem+json");
    response.end(JSON.stringify(problem));
  }
}
