import { applyDecorators } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { openApiInput, problemDetailsContent } from "#api/platform/openapi/openapi-schema";
import { BACK_OFFICE_SESSION_SCHEME } from "#api/platform/openapi/openapi.constants";
import { accountRoleRequestSchema } from "../schemas/account-role.schema.js";

export function ApiChangeAccountRole() {
  return applyDecorators(
    ApiTags("Users"),
    ApiBearerAuth(BACK_OFFICE_SESSION_SCHEME),
    ApiOperation({ description: "Change the role of an existing Back Office account." }),
    ApiParam({ name: "userId", schema: { type: "string", format: "uuid" } }),
    ApiBody({ schema: openApiInput(accountRoleRequestSchema) }),
    ApiResponse({ status: 204, description: "The account has the requested role" }),
    ApiResponse({ status: 400, description: "Invalid request", content: problemDetailsContent }),
    ApiResponse({ status: 401, description: "Invalid session", content: problemDetailsContent }),
    ApiResponse({
      status: 403,
      description: "Insufficient permission",
      content: problemDetailsContent,
    }),
    ApiResponse({ status: 404, description: "Account not found", content: problemDetailsContent }),
    ApiResponse({
      status: 409,
      description: "Requested role is unavailable",
      content: problemDetailsContent,
    }),
    ApiResponse({ status: 415, description: "Expected JSON", content: problemDetailsContent }),
  );
}
