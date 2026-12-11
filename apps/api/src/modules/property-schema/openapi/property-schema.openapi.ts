import { applyDecorators } from "@nestjs/common";
import { ApiBearerAuth, ApiResponse, ApiTags } from "@nestjs/swagger";
import { BACK_OFFICE_SESSION_SCHEME } from "#api/platform/openapi/openapi.constants";
import { problemDetailsContent } from "#api/platform/openapi/openapi-schema";

export function ApiPropertySchemaAccess() {
  return applyDecorators(
    ApiTags("Property Schema"),
    ApiBearerAuth(BACK_OFFICE_SESSION_SCHEME),
    ...[400, 401, 403].map((status) => ApiResponse({ status, content: problemDetailsContent })),
  );
}
