import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Button } from "@46/ui/button";
import { MutationNotice } from "@46/ui/mutation-notice";
import { BackOfficeWorkspace } from "@/features/identity/components/back-office-workspace";
import { BackOfficeTablePagination } from "@/features/identity/components/back-office-table-pagination";
import { backOfficeTablePath, signInPath } from "@/features/identity/back-office-routes";
import { readCatalogProperty } from "@/server/api/properties";
import { readCatalogPropertyAttributes } from "@/server/api/property-attributes";
import { propertyAttributeMessages as labels } from "@/i18n/messages/back-office/property-attributes.th";
import { propertyAttributeFormMessages as formLabels } from "@/i18n/messages/back-office/property-attribute-form.th";
import { PropertyAttributeForm } from "../forms/property-attribute-form";
import { propertyAttributeQuerySchema } from "../schemas/property-attribute-view.schema";
import {
  propertyAttributesPath,
  propertyCatalogPath,
  editPropertyPath,
} from "../property-catalog-routes";
import { PropertyAttributeCard } from "./property-attribute-card";

export async function PropertyAttributesScreen({
  propertyId,
  searchParams,
}: {
  propertyId: string;
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const parsed = propertyAttributeQuerySchema.safeParse(searchParams);
  const [record, attributes] = await Promise.all([
    readCatalogProperty(propertyId),
    readCatalogPropertyAttributes(
      propertyId,
      parsed.success ? { page: parsed.data.page, pageSize: parsed.data.pageSize } : null,
      parsed.success && parsed.data.edit === "1",
    ),
  ]);
  if (record.status === "signed-out" || attributes.status === "signed-out") redirect(signInPath);
  if (record.status === "missing" || attributes.status === "missing") notFound();
  const path = propertyAttributesPath(propertyId);
  const editing = parsed.success && parsed.data.edit === "1";
  const pagePath = editing
    ? path + "?edit=1"
    : parsed.success && parsed.data.updated === "1"
      ? path + "?updated=1"
      : path;
  const forbidden = record.status === "forbidden" || attributes.status === "forbidden";
  const data =
    !forbidden &&
    record.status === "ok" &&
    attributes.status === "ok" &&
    record.data.version === attributes.data.propertyVersion
      ? { record: record.data, attributes: attributes.data }
      : null;
  if (data && data.attributes.page > Math.max(1, data.attributes.totalPages))
    redirect(
      backOfficeTablePath(pagePath, {
        page: Math.max(1, data.attributes.totalPages),
        pageSize: data.attributes.pageSize,
      }),
    );
  const error = forbidden
    ? labels.forbidden
    : attributes.status === "invalid-query"
      ? labels.invalid
      : record.status === "ok" && attributes.status === "ok"
        ? labels.stale
        : labels.unavailable;
  return (
    <BackOfficeWorkspace active="properties">
      <section className="grid min-w-0 max-w-5xl gap-6">
        <header className="grid gap-4">
          <div>
            <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">
              {editing ? formLabels.heading : labels.heading}
            </h1>
            <p className="mt-2 text-muted-foreground">{labels.description}</p>
          </div>
          <nav aria-label={labels.heading} className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href={propertyCatalogPath} prefetch={false} />}
            >
              {labels.back}
            </Button>
            {data && (
              <>
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={
                    <Link
                      href={backOfficeTablePath(editing ? path : path + "?edit=1", {
                        page: data.attributes.page,
                        pageSize: data.attributes.pageSize,
                      })}
                      prefetch={false}
                    />
                  }
                >
                  {editing ? formLabels.read : formLabels.edit}
                </Button>
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link href={editPropertyPath(propertyId)} prefetch={false} />}
                >
                  {labels.editCore}
                </Button>
              </>
            )}
          </nav>
        </header>
        {data ? (
          <>
            {parsed.success && parsed.data.updated === "1" && (
              <MutationNotice message={formLabels.saved} />
            )}
            <div className="grid gap-4 rounded-xl border border-border bg-card p-5 sm:p-6">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  {data.record.propertyCode}
                </p>
                <h2 className="mt-1 text-xl font-semibold wrap-anywhere">
                  {data.record.internalName}
                </h2>
              </div>
              <dl className="grid gap-3 text-sm sm:grid-cols-3">
                {[
                  { label: labels.type, value: data.record.propertyType.nameTh },
                  { label: labels.propertyVersion, value: data.attributes.propertyVersion },
                  {
                    label: labels.total,
                    value: `${data.attributes.totalItems} ${labels.countUnit}`,
                  },
                ].map((row) => (
                  <div key={row.label}>
                    <dt className="text-muted-foreground">{row.label}</dt>
                    <dd className="font-medium wrap-anywhere">{row.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="border-t border-border pt-4 text-sm text-muted-foreground">
                {editing ? formLabels.description : labels.readOnly}
              </p>
            </div>
            {editing && attributes.status === "ok" && attributes.mode === "edit" ? (
              <PropertyAttributeForm
                key={`${propertyId}:${attributes.data.propertyVersion}:${attributes.data.page}:${attributes.data.pageSize}`}
                propertyId={propertyId}
                data={attributes.data}
              />
            ) : (
              <>
                {data.attributes.items.length ? (
                  <div className="grid min-w-0 items-start gap-4 md:grid-cols-2">
                    {data.attributes.items.map((item) => (
                      <PropertyAttributeCard key={item.definitionId} item={item} />
                    ))}
                  </div>
                ) : (
                  <div className="grid gap-2 rounded-xl border border-border bg-card p-6">
                    <h2 className="font-semibold">{labels.empty}</h2>
                    <p className="text-muted-foreground">{labels.emptyHint}</p>
                  </div>
                )}
                <BackOfficeTablePagination
                  navigationLabel={labels.pagination}
                  path={path}
                  page={data.attributes.page}
                  pageSize={data.attributes.pageSize}
                  totalPages={data.attributes.totalPages}
                />
              </>
            )}
          </>
        ) : (
          <div className="grid justify-items-start gap-4 rounded-xl border border-border bg-card p-5">
            <p role="alert">{error}</p>
            {!forbidden && (
              <Button
                variant="outline"
                nativeButton={false}
                render={
                  <a
                    href={
                      attributes.status === "invalid-query"
                        ? pagePath
                        : backOfficeTablePath(pagePath, parsed.success ? parsed.data : {})
                    }
                  />
                }
              >
                {attributes.status === "invalid-query" ? labels.reset : labels.retry}
              </Button>
            )}
          </div>
        )}
      </section>
    </BackOfficeWorkspace>
  );
}
