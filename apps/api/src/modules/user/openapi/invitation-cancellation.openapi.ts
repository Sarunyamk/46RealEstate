import { applyDecorators } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from "@nestjs/swagger";
import { problemDetailsContent } from "#api/platform/openapi/openapi-schema";
import { BACK_OFFICE_SESSION_SCHEME } from "#api/platform/openapi/openapi.constants";

export function ApiCancelInvitation() {
  return applyDecorators(
    ApiTags("Users"),
    ApiBearerAuth(BACK_OFFICE_SESSION_SCHEME),
    ApiOperation({ description: "Revoke the specified invitation and keep the account invited." }),
    ApiParam({ name: "userId", schema: { type: "string", format: "uuid" } }),
    ApiParam({ name: "invitationId", schema: { type: "string", format: "uuid" } }),
    ApiResponse({ status: 204, description: "The specified invitation is unusable" }),
    ApiResponse({ status: 400, description: "Invalid ID", content: problemDetailsContent }),
    ApiResponse({ status: 401, description: "Invalid session", content: problemDetailsContent }),
    ApiResponse({
      status: 403,
      description: "Insufficient permission",
      content: problemDetailsContent,
    }),
    ApiResponse({
      status: 409,
      description: "Account is not eligible for invitation cancellation",
      content: problemDetailsContent,
    }),
  );
}
