import { applyDecorators } from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import {
  openApiInput,
  openApiOutput,
  problemDetailsContent,
} from "#api/platform/openapi/openapi-schema";
import { BACK_OFFICE_SESSION_SCHEME } from "#api/platform/openapi/openapi.constants";
import {
  accountCreateRequestSchema,
  accountCreateResponseSchema,
} from "../schemas/account-create.schema.js";

export function ApiCreateAccount() {
  return applyDecorators(
    ApiTags("Users"),
    ApiBearerAuth(BACK_OFFICE_SESSION_SCHEME),
    ApiOperation({ description: "Create a Back Office account in invited status." }),
    ApiBody({ schema: openApiInput(accountCreateRequestSchema) }),
    ApiResponse({ status: 201, schema: openApiOutput(accountCreateResponseSchema) }),
    ApiResponse({ status: 400, description: "Invalid request", content: problemDetailsContent }),
    ApiResponse({ status: 401, description: "Invalid session", content: problemDetailsContent }),
    ApiResponse({
      status: 403,
      description: "Insufficient permission",
      content: problemDetailsContent,
    }),
    ApiResponse({
      status: 409,
      description: "Email already registered or role unavailable",
      content: problemDetailsContent,
    }),
    ApiResponse({ status: 415, description: "Expected JSON", content: problemDetailsContent }),
  );
}
