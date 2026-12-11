import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@46/ui/button";
import { z } from "zod";
import { backOfficeTablePath, signInPath } from "@/features/identity/back-office-routes";
import { backOfficePageQuery } from "@/features/identity/back-office-table-query";
import { BackOfficeWorkspace } from "@/features/identity/components/back-office-workspace";
import { BackOfficeTablePagination } from "@/features/identity/components/back-office-table-pagination";
import { attributeDefinitionMessages as labels } from "@/i18n/messages/back-office/attribute-definition.th";
import { readAttributeDefinitions } from "@/server/api/attribute-definitions";
import {
  attributeDefinitionsPath,
  createAttributeDefinitionPath,
} from "../attribute-definition-routes";
import { AttributeDefinitionTable } from "./attribute-definition-table";
import { PropertySchemaMutationNotice } from "./property-schema-mutation-notice";

const querySchema = z.object(backOfficePageQuery);
export async function AttributeDefinitionScreen({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const parsed = querySchema.safeParse(searchParams);
  const result = await readAttributeDefinitions(parsed.success ? parsed.data : null);
  if (result.status === "signed-out") redirect(signInPath);
  const data = result.status === "ok" ? result.data : undefined;
  if (data && data.page > Math.max(1, data.totalPages))
    redirect(
      backOfficeTablePath(
        searchParams.deprecated === "1"
          ? `${attributeDefinitionsPath}?deprecated=1`
          : attributeDefinitionsPath,
        {
          page: Math.max(1, data.totalPages),
          pageSize: data.pageSize,
        },
      ),
    );
  const error =
    result.status === "forbidden"
      ? labels.forbidden
      : result.status === "invalid-query"
        ? labels.invalid
        : labels.unavailable;
  return (
    <BackOfficeWorkspace active="attributes">
      <section className="grid min-w-0 gap-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">{labels.heading}</h1>
            <p className="mt-2 text-muted-foreground">{labels.description}</p>
          </div>
          {data && (
            <Button
              nativeButton={false}
              render={<Link href={createAttributeDefinitionPath} prefetch={false} />}
            >
              {labels.create}
            </Button>
          )}
        </header>
        {!data ? (
          <p role="alert" className="rounded-lg border border-border bg-card p-5">
            {error}
          </p>
        ) : (
          <>
            {searchParams.deprecated === "1" && (
              <PropertySchemaMutationNotice message={labels.deprecationSuccess} />
            )}
            {searchParams.created === "1" && (
              <p
                role="status"
                className="rounded-lg border border-success/30 bg-success/10 p-4 text-success"
              >
                {labels.created}
              </p>
            )}
            {data.items.length ? (
              <AttributeDefinitionTable
                items={data.items}
                rowOffset={(data.page - 1) * data.pageSize}
              />
            ) : (
              <p className="rounded-lg border border-border bg-card p-5">{labels.empty}</p>
            )}
            <BackOfficeTablePagination
              navigationLabel={labels.pagination}
              path={attributeDefinitionsPath}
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
