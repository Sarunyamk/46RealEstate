import { applyDecorators } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from "@nestjs/swagger";
import { problemDetailsContent } from "#api/platform/openapi/openapi-schema";
import { BACK_OFFICE_SESSION_SCHEME } from "#api/platform/openapi/openapi.constants";

export function ApiIssueInvitation() {
  return applyDecorators(
    ApiTags("Users"),
    ApiBearerAuth(BACK_OFFICE_SESSION_SCHEME),
    ApiOperation({ description: "Issue an invitation for an eligible Back Office account." }),
    ApiParam({ name: "userId", schema: { type: "string", format: "uuid" } }),
    ApiResponse({ status: 204, description: "Invitation issued" }),
    ApiResponse({ status: 400, description: "Invalid account ID", content: problemDetailsContent }),
    ApiResponse({ status: 401, description: "Invalid session", content: problemDetailsContent }),
    ApiResponse({
      status: 403,
      description: "Insufficient permission",
      content: problemDetailsContent,
    }),
    ApiResponse({
      status: 409,
      description: "Account is ineligible or already has an invitation",
      content: problemDetailsContent,
    }),
    ApiResponse({
      status: 503,
      description: "Invitation delivery unavailable",
      content: problemDetailsContent,
    }),
  );
}
