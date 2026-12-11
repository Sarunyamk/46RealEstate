import { applyDecorators } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiQuery, ApiResponse, ApiParam } from "@nestjs/swagger";
import {
  openApiInput,
  openApiOutput,
  problemDetailsContent,
} from "#api/platform/openapi/openapi-schema";
import {
  attributeDefinitionCreatedSchema,
  attributeDefinitionInputSchema,
  attributeDefinitionListSchema,
  attributeDefinitionUpdateSchema,
  attributeDefinitionUpdatedSchema,
} from "../schemas/attribute-definition.schema.js";
import {
  schemaPageSchema,
  schemaPageSizeSchema,
} from "../schemas/property-schema-fields.schema.js";
import { ApiPropertySchemaAccess } from "./property-schema.openapi.js";

export function ApiUpdateAttributeDefinition() {
  return applyDecorators(
    ApiPropertySchemaAccess(),
    ApiOperation({
      description:
        "Replace the complete editable snapshot using expectedVersion. Key and data type are immutable. Omitted optional metadata is cleared; defaultable fields take their schema defaults. Changed content creates a new numbered snapshot with options, applicability and Audit Event atomically. Historical snapshots remain unchanged. Identical content with the current expectedVersion creates no version or audit. Existing archived Property Type assignments may be retained; newly assigned types must be active.",
    }),
    ApiParam({ name: "definitionId", schema: { type: "string", format: "uuid" } }),
    ApiBody({ schema: openApiInput(attributeDefinitionUpdateSchema) }),
    ApiResponse({ status: 200, schema: openApiOutput(attributeDefinitionUpdatedSchema) }),
    ApiResponse({ status: 404, content: problemDetailsContent }),
    ApiResponse({
      status: 409,
      description: "Deprecated definition or expectedVersion is stale",
      content: problemDetailsContent,
    }),
    ApiResponse({ status: 415, content: problemDetailsContent }),
  );
}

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
        "List active definitions with their latest snapshot and stable pagination. Deprecated definitions are excluded; existing applicability references remain historical even when a Property Type is archived later. propertyTypes supplies current bilingual names and archive flags for assigned types, including archived types; propertyTypeIds is retained for write compatibility.",
    }),
    ApiQuery({ name: "page", required: false, schema: openApiOutput(schemaPageSchema) }),
    ApiQuery({ name: "pageSize", required: false, schema: openApiOutput(schemaPageSizeSchema) }),
    ApiResponse({ status: 200, schema: openApiOutput(attributeDefinitionListSchema) }),
  );
}
