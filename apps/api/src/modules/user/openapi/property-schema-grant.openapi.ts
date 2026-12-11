import { applyDecorators } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { BACK_OFFICE_SESSION_SCHEME } from "#api/platform/openapi/openapi.constants";
import {
  openApiInput,
  openApiOutput,
  problemDetailsContent,
} from "#api/platform/openapi/openapi-schema";
import {
  propertySchemaGrantRequestSchema,
  propertySchemaGrantResponseSchema,
} from "../schemas/property-schema-grant.schema.js";

function ApiPropertySchemaGrantAccess() {
  return applyDecorators(
    ApiTags("Users"),
    ApiBearerAuth(BACK_OFFICE_SESSION_SCHEME),
    ApiParam({ name: "userId", schema: { type: "string", format: "uuid" } }),
    ...[400, 401, 403, 404].map((status) =>
      ApiResponse({ status, content: problemDetailsContent }),
    ),
  );
}
export function ApiReadPropertySchemaGrant() {
  return applyDecorators(
    ApiPropertySchemaGrantAccess(),
    ApiOperation({
      description:
        "Read one Manager's property.schema.manage role default, existing override and effective permission (inactive accounts remain ineffective). Requires active Admin/Superadmin with user.grant.manage. Invited and disabled Managers may be configured in advance; no password/session data is exposed. Legacy ALLOW may be read but cannot be created through this workflow.",
    }),
    ApiResponse({ status: 200, schema: openApiOutput(propertySchemaGrantResponseSchema) }),
  );
}
export function ApiChangePropertySchemaGrant() {
  return applyDecorators(
    ApiPropertySchemaGrantAccess(),
    ApiOperation({
      description:
        "Set DENY or restore DEFAULT (remove the override) for a Manager's property.schema.manage only. Rechecks live actor/target scope under ordered account locks and audits atomically. expectedOverride detects conflicting changes; an already satisfied mode returns 204 without touching timestamps/audit. Sessions, links, role, status and other grants are retained. The same active Manager session sees the new permission on its next Nest request. ALLOW and arbitrary capability keys are rejected.",
    }),
    ApiBody({ schema: openApiInput(propertySchemaGrantRequestSchema) }),
    ApiResponse({ status: 204, description: "Permission mode applied or already satisfied" }),
    ApiResponse({
      status: 409,
      description: "Override changed; reload before applying a different mode",
      content: problemDetailsContent,
    }),
    ApiResponse({ status: 415, content: problemDetailsContent }),
  );
}
