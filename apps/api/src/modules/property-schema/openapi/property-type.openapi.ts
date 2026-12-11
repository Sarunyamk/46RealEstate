import { applyDecorators } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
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
  propertyTypeCreatedSchema,
  propertyTypeInputSchema,
  propertyTypeListSchema,
  propertyTypePageSchema,
  propertyTypePageSizeSchema,
  propertyTypeUpdateSchema,
} from "../schemas/property-type.schema.js";

function propertyTypeSecurity() {
  return applyDecorators(
    ApiTags("Property Schema"),
    ApiBearerAuth(BACK_OFFICE_SESSION_SCHEME),
    ...[400, 401, 403].map((status) => ApiResponse({ status, content: problemDetailsContent })),
  );
}

export function ApiCreatePropertyType() {
  return applyDecorators(
    propertyTypeSecurity(),
    ApiOperation({ description: "Create a bilingual Property Type." }),
    ApiBody({ schema: openApiInput(propertyTypeInputSchema) }),
    ApiResponse({ status: 201, schema: openApiOutput(propertyTypeCreatedSchema) }),
    ApiResponse({
      status: 409,
      description: "The key is already reserved",
      content: problemDetailsContent,
    }),
    ApiResponse({ status: 415, content: problemDetailsContent }),
  );
}

export function ApiListPropertyTypes() {
  return applyDecorators(
    propertyTypeSecurity(),
    ApiOperation({ description: "List active Property Types for Back Office schema management." }),
    ApiQuery({ name: "page", required: false, schema: openApiOutput(propertyTypePageSchema) }),
    ApiQuery({
      name: "pageSize",
      required: false,
      schema: openApiOutput(propertyTypePageSizeSchema),
    }),
    ApiResponse({ status: 200, schema: openApiOutput(propertyTypeListSchema) }),
  );
}

export function ApiUpdatePropertyType() {
  return applyDecorators(
    propertyTypeSecurity(),
    ApiOperation({
      description: "Update the bilingual names or group of an active Property Type.",
    }),
    ApiParam({ name: "typeId", schema: { type: "string", format: "uuid" } }),
    ApiBody({ schema: openApiInput(propertyTypeUpdateSchema) }),
    ApiResponse({ status: 204, description: "The Property Type has the requested values" }),
    ApiResponse({ status: 404, content: problemDetailsContent }),
    ApiResponse({
      status: 409,
      description: "The Property Type is archived",
      content: problemDetailsContent,
    }),
    ApiResponse({ status: 415, content: problemDetailsContent }),
  );
}

export function ApiArchivePropertyType() {
  return applyDecorators(
    propertyTypeSecurity(),
    ApiOperation({
      description:
        "Archive a Property Type without deleting its data or releasing its key. Repeated requests are harmless.",
    }),
    ApiParam({ name: "typeId", schema: { type: "string", format: "uuid" } }),
    ApiResponse({ status: 204, description: "The Property Type is archived" }),
    ApiResponse({ status: 404, content: problemDetailsContent }),
  );
}
