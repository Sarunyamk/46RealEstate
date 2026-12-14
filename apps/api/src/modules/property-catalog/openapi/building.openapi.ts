import { applyDecorators } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiResponse } from "@nestjs/swagger";
import {
  openApiInput,
  openApiOutput,
  problemDetailsContent,
} from "#api/platform/openapi/openapi-schema";
import {
  buildingInputSchema,
  buildingRecordSchema,
  buildingListSchema,
  projectChoicesSchema,
} from "../schemas/building.schema.js";
import { ApiCatalogPagination } from "./property-catalog.openapi.js";
export function ApiCreateBuilding() {
  return applyDecorators(
    ApiOperation({
      description:
        "Create Building context with required Thai/English names and optional Project. Requires an active Superadmin/Admin/Manager with property.catalog.manage. Server assigns immutable BL code, creator and timestamps; Building and building.created Audit commit atomically. Referenced Project is checked under a shared row lock; missing returns 404, archived returns 409. No Property/Unit/Listing is created. Bounded code collision retries.",
    }),
    ApiBody({ schema: openApiInput(buildingInputSchema) }),
    ApiResponse({ status: 201, schema: openApiOutput(buildingRecordSchema) }),
    ...[404, 409, 415].map((status) => ApiResponse({ status, content: problemDetailsContent })),
  );
}
export function ApiListBuildings() {
  return applyDecorators(
    ApiCatalogPagination(),
    ApiOperation({
      description:
        "List non-archived Buildings in a consistent Catalog-authorized snapshot, ordered by createdAt/id descending. Standalone Project is null; existing archived Project references retain current names/code/archive flag. Private/no-store; no creator contacts or location data.",
    }),
    ApiResponse({ status: 200, schema: openApiOutput(buildingListSchema) }),
  );
}
export function ApiBuildingProjectChoices() {
  return applyDecorators(
    ApiCatalogPagination(),
    ApiOperation({
      description:
        "Read bounded active Project identity/code/bilingual names for Building intake using Catalog authorization. No contact, creator, lifecycle timestamps or location fields.",
    }),
    ApiResponse({ status: 200, schema: openApiOutput(projectChoicesSchema) }),
  );
}
