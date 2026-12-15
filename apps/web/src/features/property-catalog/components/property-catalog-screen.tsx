import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Button } from "@46/ui/button";
import { MutationNotice } from "@46/ui/mutation-notice";
import { BackOfficeWorkspace } from "@/features/identity/components/back-office-workspace";
import { BackOfficeTablePagination } from "@/features/identity/components/back-office-table-pagination";
import { backOfficePageQuery } from "@/features/identity/back-office-table-query";
import { signInPath } from "@/features/identity/back-office-routes";
import { propertyTypeChoicePageSchema } from "@/features/property-schema/forms/property-type-choice.schema";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import {
  readCatalogProperties,
  readCatalogTypes,
  readPropertyProjects,
  readPropertyBuildings,
} from "@/server/api/properties";
import {
  projectPropertyProjectChoices,
  projectPropertyBuildingChoices,
} from "../forms/property-context-choice.schema";
import {
  createPropertyPath,
  propertyCatalogPath,
  propertyCatalogListPath,
} from "../property-catalog-routes";
import { PropertyCreateForm } from "../forms/property-create-form";
import { PropertyCatalogTable } from "./property-catalog-table";
const querySchema = z.strictObject({
  ...backOfficePageQuery,
  created: z.literal("1").optional(),
  updated: z.literal("1").optional(),
  archived: z.literal("1").optional(),
});
export async function PropertyCatalogScreen({
  create = false,
  searchParams = {},
}: {
  create?: boolean;
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const parsed = querySchema.safeParse(searchParams);
  const list = create
    ? null
    : await readCatalogProperties(
        parsed.success ? { page: parsed.data.page, pageSize: parsed.data.pageSize } : null,
      );
  const [choices, projects, buildings] = create
    ? await Promise.all([readCatalogTypes(), readPropertyProjects(), readPropertyBuildings()])
    : ([null, null, null] as const);
  if ([list, choices, projects, buildings].some((result) => result?.status === "signed-out"))
    redirect(signInPath);
  if (list?.status === "ok" && list.data.page > Math.max(1, list.data.totalPages))
    redirect(
      propertyCatalogListPath({
        created: searchParams.created === "1",
        updated: searchParams.updated === "1",
        archived: searchParams.archived === "1",
        page: Math.max(1, list.data.totalPages),
        pageSize: list.data.pageSize,
      }),
    );
  const projected =
    choices?.status === "ok" ? propertyTypeChoicePageSchema.safeParse(choices.data) : null;
  const status = create ? choices?.status : list?.status;
  const error =
    status === "forbidden"
      ? labels.forbidden
      : status === "invalid-query"
        ? labels.invalid
        : labels.unavailable;
  return (
    <BackOfficeWorkspace active="properties">
      <section className={create ? "grid w-full max-w-2xl gap-6" : "grid min-w-0 gap-6"}>
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">
              {create ? labels.create : labels.heading}
            </h1>
            <p className="mt-2 text-muted-foreground">
              {create ? labels.draftHint : labels.description}
            </p>
          </div>
          {!create && list?.status === "ok" && (
            <Button
              nativeButton={false}
              render={<Link href={createPropertyPath} prefetch={false} />}
            >
              {labels.create}
            </Button>
          )}
        </header>
        {create ? (
          projected?.success ? (
            projected.data.items.length ? (
              <PropertyCreateForm
                types={projected.data}
                projects={
                  projects?.status === "ok" ? projectPropertyProjectChoices(projects.data) : null
                }
                buildings={
                  buildings?.status === "ok" ? projectPropertyBuildingChoices(buildings.data) : null
                }
              />
            ) : (
              <p className="rounded-lg border border-border bg-card p-5">{labels.noTypes}</p>
            )
          ) : (
            <div className="grid gap-3 rounded-lg border border-border bg-card p-5">
              <p role="alert">{error}</p>
              <Link className="underline" href={createPropertyPath} prefetch={false}>
                {labels.retry}
              </Link>
            </div>
          )
        ) : list?.status === "ok" ? (
          <>
            {searchParams.archived === "1" && <MutationNotice message={labels.archiveSuccess} />}
            {searchParams.archived !== "1" && searchParams.created === "1" && (
              <MutationNotice message={labels.success} />
            )}
            {searchParams.archived !== "1" &&
              searchParams.created !== "1" &&
              searchParams.updated === "1" && <MutationNotice message={labels.updatedSuccess} />}
            {list.data.items.length ? (
              <PropertyCatalogTable
                items={list.data.items}
                rowOffset={(list.data.page - 1) * list.data.pageSize}
              />
            ) : (
              <p className="rounded-lg border border-border bg-card p-5">{labels.empty}</p>
            )}
            <BackOfficeTablePagination
              navigationLabel={labels.pagination}
              path={propertyCatalogPath}
              page={list.data.page}
              pageSize={list.data.pageSize}
              totalPages={list.data.totalPages}
            />
          </>
        ) : (
          <div className="grid gap-3 rounded-lg border border-border bg-card p-5">
            <p role="alert">{error}</p>
            <Link href={propertyCatalogPath} className="underline" prefetch={false}>
              {labels.retry}
            </Link>
          </div>
        )}
        {create && (!projected?.success || !projected.data.items.length) && (
          <Link
            href={propertyCatalogPath}
            prefetch={false}
            className="inline-flex min-h-11 items-center text-sm underline"
          >
            {labels.back}
          </Link>
        )}
      </section>
    </BackOfficeWorkspace>
  );
}
