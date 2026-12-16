import { applyDecorators } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiResponse } from "@nestjs/swagger";
import {
  openApiInput,
  openApiOutput,
  problemDetailsContent,
} from "#api/platform/openapi/openapi-schema";
import { ApiCatalogPagination } from "./property-catalog.openapi.js";
import { ApiPropertyParameter } from "./property-edit.openapi.js";
import {
  propertyTypeChangePreviewInputSchema,
  propertyTypeChangePreviewSchema,
} from "../schemas/property-type-change.schema.js";

export function ApiPreviewPropertyTypeChange() {
  return applyDecorators(
    ApiPropertyParameter(),
    ApiCatalogPagination(),
    ApiOperation({
      description:
        "Read-only, private/no-store impact preview under live Catalog authorization and expectedPropertyVersion. Returns current non-retired value identities and saved-version labels whose saved version does not apply to the target Type, including deprecated definitions. No raw values or private Property facts. Same Type returns zero impacts, including a retained archived Type. Missing/archived Property or missing target returns404; stale Property or a different archived target returns409. Count, page, target labels and full-set SHA256 confirmationKey share one snapshot. Key binds Property identity/version, target metadata and every affected record independently of pagination; zero impacts returns null. The key is a freshness fingerprint, not an authentication token or proof the user reviewed every page. No persistence, version, timestamp or Audit changes. Supply this key as attributeRetirementConfirmation in the existing versioned PUT when retirement is required; PUT rechecks the full set under locks. Preview itself never mutates or reserves the snapshot.",
    }),
    ApiBody({ schema: openApiInput(propertyTypeChangePreviewInputSchema) }),
    ApiResponse({ status: 200, schema: openApiOutput(propertyTypeChangePreviewSchema) }),
    ...[404, 409, 415].map((status) => ApiResponse({ status, content: problemDetailsContent })),
  );
}
