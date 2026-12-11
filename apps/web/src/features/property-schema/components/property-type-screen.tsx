import { Button } from "@46/ui/button";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { backOfficeTablePath, signInPath } from "@/features/identity/back-office-routes";
import { backOfficePageQuery } from "@/features/identity/back-office-table-query";
import { BackOfficeWorkspace } from "@/features/identity/components/back-office-workspace";
import { BackOfficeTablePagination } from "@/features/identity/components/back-office-table-pagination";
import { propertySchemaMessages as labels } from "@/i18n/messages/back-office/property-schema.th";
import { readPropertyTypes } from "@/server/api/property-types";
import { createPropertyTypePath, propertyTypesPath } from "../property-type-routes";
import { PropertyTypeForm } from "../forms/property-type-form";
import { PropertyTypeTable } from "./property-type-table";
import { PropertyTypeArchiveNotice } from "./property-type-archive-notice";

const querySchema = z.object(backOfficePageQuery);

export async function PropertyTypeScreen({
  create = false,
  searchParams = {},
}: {
  create?: boolean;
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const parsed = querySchema.safeParse(searchParams);
  const result = await readPropertyTypes(parsed.success ? parsed.data : null);
  if (result.status === "signed-out") redirect(signInPath);
  const data = result.status === "ok" ? result.data : undefined;
  if (!create && data && data.page > Math.max(1, data.totalPages)) {
    redirect(
      backOfficeTablePath(
        searchParams.archived === "1" ? `${propertyTypesPath}?archived=1` : propertyTypesPath,
        {
          page: Math.max(1, data.totalPages),
          pageSize: data.pageSize,
        },
      ),
    );
  }
  const error =
    result.status === "forbidden"
      ? labels.forbidden
      : result.status === "invalid-query"
        ? labels.invalid
        : labels.unavailable;
  return (
    <BackOfficeWorkspace active="propertyTypes">
      <section className={create ? "grid w-full max-w-xl gap-6" : "grid min-w-0 gap-6"}>
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">
              {create ? labels.create : labels.heading}
            </h1>
            <p className="mt-2 text-muted-foreground">{labels.description}</p>
          </div>
          {!create && data && (
            <Button
              nativeButton={false}
              render={<Link href={createPropertyTypePath} prefetch={false} />}
            >
              {labels.create}
            </Button>
          )}
        </header>
        {!data ? (
          <p role="alert" className="rounded-lg border border-border bg-card p-5">
            {error}
          </p>
        ) : create ? (
          <PropertyTypeForm />
        ) : (
          <>
            {searchParams.archived === "1" && <PropertyTypeArchiveNotice />}
            {searchParams.created === "1" && (
              <p
                role="status"
                className="rounded-lg border border-success/30 bg-success/10 p-4 text-success"
              >
                {labels.success}
              </p>
            )}
            {data.items.length ? (
              <PropertyTypeTable items={data.items} rowOffset={(data.page - 1) * data.pageSize} />
            ) : (
              <p className="rounded-lg border border-border bg-card p-5">{labels.empty}</p>
            )}
            <BackOfficeTablePagination
              navigationLabel={labels.pagination}
              path={propertyTypesPath}
              page={data.page}
              pageSize={data.pageSize}
              totalPages={data.totalPages}
            />
          </>
        )}
      </section>
    </BackOfficeWorkspace>
  );
}
