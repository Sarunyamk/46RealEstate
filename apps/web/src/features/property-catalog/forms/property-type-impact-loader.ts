import type { PreviewPropertyTypeChangeData } from "@46/api-client";
import { propertyTypeImpactSchema } from "../schemas/property-type-impact.schema";

export async function loadPropertyTypeImpact(
  propertyId: string,
  body: PreviewPropertyTypeChangeData["body"],
  page: number,
  pageSize: number,
) {
  const response = await fetch(
    `/api/properties/${encodeURIComponent(propertyId)}/type-change-preview?page=${page}&pageSize=${pageSize}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    },
  );
  if (!response.ok) return { ok: false, status: response.status } as const;
  const data = propertyTypeImpactSchema.safeParse(await response.json());
  return data.success
    ? ({ ok: true, data: data.data } as const)
    : ({ ok: false, status: 503 } as const);
}
