import { applyDecorators } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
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
  catalogPageSchema,
  catalogPageSizeSchema,
  propertyInputSchema,
  propertyListSchema,
  propertyRecordSchema,
  propertyTypeChoicesSchema,
} from "../schemas/property-catalog.schema.js";

export function ApiPropertyCatalogAccess() {
  return applyDecorators(
    ApiTags("Property Catalog"),
    ApiBearerAuth(BACK_OFFICE_SESSION_SCHEME),
    ...[400, 401, 403, 503].map((status) =>
      ApiResponse({ status, content: problemDetailsContent }),
    ),
  );
}
export function ApiCreateProperty() {
  return applyDecorators(
    ApiOperation({
      description:
        "Create an independently brokered draft Property. Requires property.catalog.manage and an active Superadmin/Admin/Manager session. Nest creates an immutable PR- code, attributes the creator from the session, validates an active Property Type under locks and records an Audit Event atomically. Area is an exact decimal string or null. Unknown/code/actor/publication fields are rejected. No Listing or public publication is created. Code collision retries are bounded.",
    }),
    ApiBody({ schema: openApiInput(propertyInputSchema) }),
    ApiResponse({ status: 201, schema: openApiOutput(propertyRecordSchema) }),
    ApiResponse({
      status: 404,
      description: "Referenced Property Type does not exist",
      content: problemDetailsContent,
    }),
    ApiResponse({
      status: 409,
      description: "Referenced Property Type is archived",
      content: problemDetailsContent,
    }),
    ApiResponse({ status: 415, content: problemDetailsContent }),
  );
}
export function ApiCatalogPagination() {
  return applyDecorators(
    ApiQuery({ name: "page", required: false, schema: openApiOutput(catalogPageSchema) }),
    ApiQuery({ name: "pageSize", required: false, schema: openApiOutput(catalogPageSizeSchema) }),
  );
}
export function ApiListProperties() {
  return applyDecorators(
    ApiCatalogPagination(),
    ApiOperation({
      description:
        "List non-archived Property Catalog records ordered by createdAt/id descending. Rechecks the live session and property.catalog.manage before querying/counting, with a consistent read snapshot. Internal metadata is private/no-store; archived type names remain readable. This is not the public Listing API.",
    }),
    ApiResponse({ status: 200, schema: openApiOutput(propertyListSchema) }),
  );
}
export function ApiPropertyTypeChoices() {
  return applyDecorators(
    ApiCatalogPagination(),
    ApiOperation({
      description:
        "Read bounded active Property Type choices for Catalog intake. Uses property.catalog.manage rather than property.schema.manage and never grants schema editing rights. Returns only identity and Thai/English labels.",
    }),
    ApiResponse({ status: 200, schema: openApiOutput(propertyTypeChoicesSchema) }),
  );
}
