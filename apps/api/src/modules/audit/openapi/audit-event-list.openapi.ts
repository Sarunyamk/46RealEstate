import { applyDecorators } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from "@nestjs/swagger";
import { BACK_OFFICE_SESSION_SCHEME } from "#api/platform/openapi/openapi.constants";
import { openApiOutput, problemDetailsContent } from "#api/platform/openapi/openapi-schema";
import {
  auditEventListResponseSchema,
  auditPageSchema,
  auditPageSizeSchema,
} from "../schemas/audit-event-list.schema.js";

export function ApiListAuditEvents() {
  return applyDecorators(
    ApiTags("Audit"),
    ApiBearerAuth(BACK_OFFICE_SESSION_SCHEME),
    ApiOperation({ description: "List Internal User Audit Events visible to the signed-in user." }),
    ApiQuery({ name: "page", required: false, schema: openApiOutput(auditPageSchema) }),
    ApiQuery({ name: "pageSize", required: false, schema: openApiOutput(auditPageSizeSchema) }),
    ApiResponse({ status: 200, schema: openApiOutput(auditEventListResponseSchema) }),
    ApiResponse({ status: 400, description: "Invalid query", content: problemDetailsContent }),
    ApiResponse({ status: 401, description: "Invalid session", content: problemDetailsContent }),
    ApiResponse({
      status: 403,
      description: "Insufficient permission",
      content: problemDetailsContent,
    }),
  );
}
