import { applyDecorators } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from "@nestjs/swagger";
import { openApiOutput, problemDetailsContent } from "#api/platform/openapi/openapi-schema";
import { BACK_OFFICE_SESSION_SCHEME } from "#api/platform/openapi/openapi.constants";
import {
  userListPageSchema,
  userListPageSizeSchema,
  userListResponseSchema,
  userListStatusSchema,
} from "../schemas/user-list.schema.js";

export function ApiListUsers() {
  return applyDecorators(
    ApiTags("Users"),
    ApiBearerAuth(BACK_OFFICE_SESSION_SCHEME),
    ApiOperation({ description: "List Back Office accounts visible to the signed-in user." }),
    ApiQuery({ name: "status", required: false, schema: openApiOutput(userListStatusSchema) }),
    ApiQuery({ name: "page", required: false, schema: openApiOutput(userListPageSchema) }),
    ApiQuery({ name: "pageSize", required: false, schema: openApiOutput(userListPageSizeSchema) }),
    ApiResponse({ status: 200, schema: openApiOutput(userListResponseSchema) }),
    ApiResponse({ status: 400, description: "Invalid query", content: problemDetailsContent }),
    ApiResponse({ status: 401, description: "Invalid session", content: problemDetailsContent }),
    ApiResponse({
      status: 403,
      description: "Insufficient permission",
      content: problemDetailsContent,
    }),
  );
}
