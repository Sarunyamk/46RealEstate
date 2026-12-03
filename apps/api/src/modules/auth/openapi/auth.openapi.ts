import { applyDecorators } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import {
  openApiInput,
  openApiOutput,
  problemDetailsContent,
} from "../../../platform/openapi/openapi-schema.js";
import { BACK_OFFICE_SESSION_SCHEME } from "../../../platform/openapi/openapi.constants.js";
import {
  loginRequestSchema,
  loginResponseSchema,
  sessionResponseSchema,
} from "../schemas/auth.schema.js";

export function ApiAuthController() {
  return applyDecorators(
    ApiTags("Auth"),
    ApiResponse({
      status: 401,
      description: "Invalid credentials or session",
      content: problemDetailsContent,
    }),
  );
}

export function ApiLogin() {
  return applyDecorators(
    ApiOperation({
      description: "Sign in and optionally rotate an existing bearer session.",
      security: [{}, { [BACK_OFFICE_SESSION_SCHEME]: [] }],
    }),
    ApiBody({ schema: openApiInput(loginRequestSchema) }),
    ApiResponse({ status: 400, description: "Invalid request", content: problemDetailsContent }),
    ApiResponse({ status: 415, description: "Expected JSON", content: problemDetailsContent }),
    ApiResponse({
      status: 429,
      description: "Too many sign-in requests",
      content: problemDetailsContent,
    }),
    ApiResponse({ status: 200, schema: openApiOutput(loginResponseSchema) }),
  );
}

export function ApiSession() {
  return applyDecorators(
    ApiBearerAuth(BACK_OFFICE_SESSION_SCHEME),
    ApiResponse({ status: 200, schema: openApiOutput(sessionResponseSchema) }),
  );
}

export function ApiLogout() {
  return applyDecorators(
    ApiBearerAuth(BACK_OFFICE_SESSION_SCHEME),
    ApiResponse({ status: 204, description: "Session revoked" }),
  );
}
