import { applyDecorators } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiParam, ApiResponse } from "@nestjs/swagger";
import {
  openApiInput,
  openApiOutput,
  problemDetailsContent,
} from "#api/platform/openapi/openapi-schema";
import { propertyDetailSchema, propertyUpdateSchema } from "../schemas/property-edit.schema.js";
import { propertyArchiveSchema } from "../schemas/property-archive.schema.js";
export function ApiPropertyParameter() {
  return ApiParam({ name: "propertyId", schema: { type: "string", format: "uuid" } });
}
export function ApiArchiveProperty() {
  return applyDecorators(
    ApiPropertyParameter(),
    ApiOperation({
      description:
        "Archive a Draft Property under live Catalog authorization. Requires expectedVersion for an active record; stale returns 409, missing 404. Sets archivedAt/updatedAt and increments version with one atomic property.archived Audit. Preserves all facts, code, attribution and context; no parent cascade, hard delete, restore or publication command. Authorized retries for already archived Properties return empty 204 without another write or Audit, even with the original version. Authorization is rechecked before this no-op. Active Int32 version exhaustion returns 503. Existing list/detail reads exclude archived Properties.",
    }),
    ApiBody({ schema: openApiInput(propertyArchiveSchema) }),
    ApiResponse({ status: 204, description: "Archived or already archived; no response body" }),
    ...[404, 409, 415].map((status) => ApiResponse({ status, content: problemDetailsContent })),
  );
}
export function ApiReadProperty() {
  return applyDecorators(
    ApiPropertyParameter(),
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
    ApiPropertyParameter(),
    ApiOperation({
      description:
        "Update the editable Draft Property snapshot with expectedVersion. Requires live Catalog authorization. The original six fields require explicit nullable area/legacy/context values; direct Project/Building remain exclusive. Added bedrooms/bathrooms/floorLabel may be omitted by older clients: omission preserves locked current values, while explicit null clears a fact. Room counts are nonnegative Int32 integers (zero differs from unknown); the floor is trimmed nonblank display text up to 32 characters. Identity/code/creator/createdAt are immutable. Stale versions/archived Property or newly selected archived references return 409; missing Property/references return 404. Retained archived references remain valid; selecting another Building rechecks its effective Project. A real change increments version, updates updatedAt and commits property.updated Audit atomically. Identical values at the current version return unchanged detail with no timestamp/version/audit write. Int32 version exhaustion returns 503 for a real change. Type changes with affected current Attribute Values require attributeRetirementConfirmation equal to the full-set key from type-change-preview for this Property/version/target. Missing, stale, wrong-target or unsolicited confirmation returns409 without writes; unknown/malformed confirmation returns400. The server recomputes impacts after locking Property and target Type, retires only non-applicable saved-version values, then changes Type and appends the same property.updated Audit atomically with one version increment. Compatible values and retired history are preserved; changing Type back never restores values. Retired value IDs/count/key are safe Audit metadata, without values/labels. Different archived targets, invalid context or downstream failures retire nothing. A lost-response retry must read the latest state before resubmission. No automatic POST/PUT retry or publication workflow.",
    }),
    ApiBody({ schema: openApiInput(propertyUpdateSchema) }),
    ApiResponse({ status: 200, schema: openApiOutput(propertyDetailSchema) }),
    ...[404, 409, 415].map((status) => ApiResponse({ status, content: problemDetailsContent })),
  );
}
