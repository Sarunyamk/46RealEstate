import { applyDecorators } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { openApiInput, problemDetailsContent } from "#api/platform/openapi/openapi-schema";
import { passwordLinkSchema } from "../schemas/password-link.schema.js";

export function ApiAcceptInvitation() {
  return applyDecorators(
    ApiTags("Users"),
    ApiOperation({
      description: "Accept a Back Office invitation using the single-use link token.",
    }),
    ApiBody({ schema: openApiInput(passwordLinkSchema) }),
    ApiResponse({ status: 204, description: "Invitation accepted" }),
    ApiResponse({
      status: 400,
      description: "Invalid request or password",
      content: problemDetailsContent,
    }),
    ApiResponse({ status: 401, description: "Invalid invitation", content: problemDetailsContent }),
    ApiResponse({ status: 415, description: "Expected JSON", content: problemDetailsContent }),
    ApiResponse({ status: 429, description: "Too many requests", content: problemDetailsContent }),
  );
}
