import { applyDecorators } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiParam, ApiQuery, ApiResponse } from "@nestjs/swagger";
import { ApiPropertySchemaAccess } from "./property-schema.openapi.js";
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

export function ApiCreatePropertyType() {
  return applyDecorators(
    ApiPropertySchemaAccess(),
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
    ApiPropertySchemaAccess(),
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
    ApiPropertySchemaAccess(),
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
    ApiPropertySchemaAccess(),
    ApiOperation({
      description:
        "Archive a Property Type without deleting its data or releasing its key. Repeated requests are harmless.",
    }),
    ApiParam({ name: "typeId", schema: { type: "string", format: "uuid" } }),
    ApiResponse({ status: 204, description: "The Property Type is archived" }),
    ApiResponse({ status: 404, content: problemDetailsContent }),
  );
}
