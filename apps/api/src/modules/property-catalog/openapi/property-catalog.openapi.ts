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
  propertyProjectChoicesSchema,
  propertyBuildingChoicesSchema,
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
        "Create an independently brokered draft Property. Requires property.catalog.manage and an active Superadmin/Admin/Manager session. Nest creates an immutable PR- code and attributes the creator. Optional directProjectId and buildingId are mutually exclusive; omit both for standalone. Building supplies the effective Project without an override. Active Type, Building and effective Project are validated under row locks; Property and Audit commit atomically. Optional bedrooms/bathrooms are nonnegative Int32 counts; zero is distinct from unknown/null. floorLabel is trimmed nonblank display text up to 32 characters or null, not a numeric floor or total storeys. Omitted intake facts become null. Area is an exact decimal string or null. Unknown/code/actor/publication fields are rejected. No Listing/public publication. Bounded code collision retries.",
    }),
    ApiBody({ schema: openApiInput(propertyInputSchema) }),
    ApiResponse({ status: 201, schema: openApiOutput(propertyRecordSchema) }),
    ApiResponse({
      status: 404,
      description: "Referenced Property Type, Project or Building does not exist",
      content: problemDetailsContent,
    }),
    ApiResponse({
      status: 409,
      description: "Referenced Property Type, Building or effective Project is archived",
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
        "List non-archived Property Catalog records ordered by createdAt/id descending. Rechecks the live session and property.catalog.manage before querying/counting, with a consistent read snapshot. Project is derived from Building when present, otherwise direct Project. Existing archived references retain current names/codes/archive flags. No parent means null. Room counts and display floor label are returned as explicit nullable facts. Internal metadata is private/no-store; no contacts or locations. This is not the public Listing API.",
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
export function ApiPropertyProjectChoices() {
  return applyDecorators(
    ApiCatalogPagination(),
    ApiOperation({
      description:
        "Read bounded active Project identity/code/bilingual names for direct Property intake under Catalog authorization. Private/no-store. Selection does not reserve eligibility; creation checks again.",
    }),
    ApiResponse({ status: 200, schema: openApiOutput(propertyProjectChoicesSchema) }),
  );
}
export function ApiPropertyBuildingChoices() {
  return applyDecorators(
    ApiCatalogPagination(),
    ApiOperation({
      description:
        "Read bounded active Building identity/code/bilingual names with effective Project identity/code/names, or null for standalone Buildings. Buildings in archived Projects are excluded. Catalog authorization, consistent snapshot and private/no-store. Creation rechecks eligibility.",
    }),
    ApiResponse({ status: 200, schema: openApiOutput(propertyBuildingChoicesSchema) }),
  );
}
