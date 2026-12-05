import { applyDecorators } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { openApiInput, problemDetailsContent } from "#api/platform/openapi/openapi-schema";
import { passwordLinkSchema } from "../schemas/password-link.schema.js";
import { passwordResetRequestSchema } from "../schemas/password-reset-request.schema.js";

export function ApiRequestPasswordReset() {
  return applyDecorators(
    ApiTags("Users"),
    ApiOperation({
      description:
        "Request a Back Office password reset. The response is the same for eligible and unknown email addresses.",
    }),
    ApiBody({ schema: openApiInput(passwordResetRequestSchema) }),
    ApiResponse({ status: 202, description: "Password reset request accepted" }),
    ApiResponse({ status: 400, description: "Invalid request", content: problemDetailsContent }),
    ApiResponse({ status: 415, description: "Expected JSON", content: problemDetailsContent }),
    ApiResponse({ status: 429, description: "Too many requests", content: problemDetailsContent }),
    ApiResponse({
      status: 503,
      description: "Password reset delivery unavailable",
      content: problemDetailsContent,
    }),
  );
}

export function ApiResetPassword() {
  return applyDecorators(
    ApiTags("Users"),
    ApiOperation({
      description: "Set a new Back Office password using the single-use reset token.",
    }),
    ApiBody({ schema: openApiInput(passwordLinkSchema) }),
    ApiResponse({ status: 204, description: "Password reset" }),
    ApiResponse({
      status: 400,
      description: "Invalid request or password",
      content: problemDetailsContent,
    }),
    ApiResponse({ status: 401, description: "Invalid reset link", content: problemDetailsContent }),
    ApiResponse({ status: 415, description: "Expected JSON", content: problemDetailsContent }),
    ApiResponse({ status: 429, description: "Too many requests", content: problemDetailsContent }),
  );
}
