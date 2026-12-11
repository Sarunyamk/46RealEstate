import { applyDecorators } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiQuery, ApiResponse } from "@nestjs/swagger";
import {
  openApiInput,
  openApiOutput,
  problemDetailsContent,
} from "#api/platform/openapi/openapi-schema";
import {
  attributeDefinitionCreatedSchema,
  attributeDefinitionInputSchema,
  attributeDefinitionListSchema,
} from "../schemas/attribute-definition.schema.js";
import {
  schemaPageSchema,
  schemaPageSizeSchema,
} from "../schemas/property-schema-fields.schema.js";
import { ApiPropertySchemaAccess } from "./property-schema.openapi.js";

export function ApiCreateAttributeDefinition() {
  return applyDecorators(
    ApiPropertySchemaAccess(),
    ApiOperation({
      description:
        "Create an Attribute Definition and its first snapshot atomically. Numeric validation bounds use decimal strings (12 integer / 6 fractional digits). Only distinct active Property Types and type-specific validation keys are accepted; discovery flags require public visibility. Core/workflow/access keys are reserved.",
    }),
    ApiBody({ schema: openApiInput(attributeDefinitionInputSchema) }),
    ApiResponse({ status: 201, schema: openApiOutput(attributeDefinitionCreatedSchema) }),
    ApiResponse({
      status: 409,
      description: "The attribute key is reserved",
      content: problemDetailsContent,
    }),
    ApiResponse({ status: 415, content: problemDetailsContent }),
  );
}

export function ApiListAttributeDefinitions() {
  return applyDecorators(
    ApiPropertySchemaAccess(),
    ApiOperation({
      description:
        "List active definitions with their latest snapshot and stable pagination. Deprecated definitions are excluded; existing applicability references remain historical even when a Property Type is archived later.",
    }),
    ApiQuery({ name: "page", required: false, schema: openApiOutput(schemaPageSchema) }),
    ApiQuery({ name: "pageSize", required: false, schema: openApiOutput(schemaPageSizeSchema) }),
    ApiResponse({ status: 200, schema: openApiOutput(attributeDefinitionListSchema) }),
  );
}
