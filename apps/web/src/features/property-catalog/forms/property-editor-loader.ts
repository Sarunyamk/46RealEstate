import { propertyEditorSchema, type PropertyEditorData } from "./property-editor.schema";

export async function loadPropertyEditor(
  propertyId: string,
  signal?: AbortSignal,
): Promise<
  | { status: "ok"; data: PropertyEditorData }
  | { status: "signed-out" | "forbidden" | "missing" | "unavailable" }
> {
  try {
    const timeout = AbortSignal.timeout(8000);
    const response = await fetch(`/api/properties/${encodeURIComponent(propertyId)}`, {
      cache: "no-store",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (response.status === 401) return { status: "signed-out" };
    if (response.status === 403) return { status: "forbidden" };
    if (response.status === 404) return { status: "missing" };
    if (response.ok) {
      const parsed = propertyEditorSchema.safeParse(await response.json());
      if (parsed.success) return { status: "ok", data: parsed.data };
    }
  } catch {
    /* A private read failure is shown by the owning interaction. */
  }
  return { status: "unavailable" };
}
