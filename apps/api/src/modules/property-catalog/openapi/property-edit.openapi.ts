import { applyDecorators } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiParam, ApiResponse } from "@nestjs/swagger";
import {
  openApiInput,
  openApiOutput,
  problemDetailsContent,
} from "#api/platform/openapi/openapi-schema";
import { propertyDetailSchema, propertyUpdateSchema } from "../schemas/property-edit.schema.js";
function propertyParameter() {
  return ApiParam({ name: "propertyId", schema: { type: "string", format: "uuid" } });
}
export function ApiReadProperty() {
  return applyDecorators(
    propertyParameter(),
    ApiOperation({
      description:
        "Read one non-archived Property under live Catalog authorization in a consistent snapshot. Private/no-store; includes version, nullable bedrooms/bathrooms/floorLabel, normalized directProjectId/buildingId and current reference labels/archive flags. No contacts/location/provider metadata. Missing or archived Property returns 404.",
    }),
    ApiResponse({ status: 200, schema: openApiOutput(propertyDetailSchema) }),
    ApiResponse({ status: 404, content: problemDetailsContent }),
  );
}
export function ApiUpdateProperty() {
  return applyDecorators(
    propertyParameter(),
    ApiOperation({
      description:
        "Update the editable Draft Property snapshot with expectedVersion. Requires live Catalog authorization. The original six fields require explicit nullable area/legacy/context values; direct Project/Building remain exclusive. Added bedrooms/bathrooms/floorLabel may be omitted by older clients: omission preserves locked current values, while explicit null clears a fact. Room counts are nonnegative Int32 integers (zero differs from unknown); the floor is trimmed nonblank display text up to 32 characters. Identity/code/creator/createdAt are immutable. Stale versions/archived Property or newly selected archived references return 409; missing Property/references return 404. Retained archived references remain valid; selecting another Building rechecks its effective Project. A real change increments version, updates updatedAt and commits property.updated Audit atomically. Identical values at the current version return unchanged detail with no timestamp/version/audit write. Int32 version exhaustion returns 503 for a real change. No automatic POST/PUT retry or publication workflow.",
    }),
    ApiBody({ schema: openApiInput(propertyUpdateSchema) }),
    ApiResponse({ status: 200, schema: openApiOutput(propertyDetailSchema) }),
    ...[404, 409, 415].map((status) => ApiResponse({ status, content: problemDetailsContent })),
  );
}
