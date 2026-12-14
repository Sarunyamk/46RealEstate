import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Button } from "@46/ui/button";
import { MutationNotice } from "@46/ui/mutation-notice";
import { BackOfficeWorkspace } from "@/features/identity/components/back-office-workspace";
import { BackOfficeTablePagination } from "@/features/identity/components/back-office-table-pagination";
import { backOfficePageQuery } from "@/features/identity/back-office-table-query";
import { signInPath } from "@/features/identity/back-office-routes";
import { buildingMessages as labels } from "@/i18n/messages/back-office/building.th";
import { readBuildings, readBuildingProjects } from "@/server/api/buildings";
import { buildingsPath, createBuildingPath, buildingListPath } from "../building-routes";
import {
  buildingProjectChoicePageSchema,
  toBuildingProjectReferencePage,
} from "../forms/building-project-choice.schema";
import { BuildingCreateForm } from "../forms/building-create-form";
import { BuildingTable } from "./building-table";
const querySchema = z.strictObject({ ...backOfficePageQuery, created: z.literal("1").optional() });
export async function BuildingScreen({
  create = false,
  searchParams = {},
}: {
  create?: boolean;
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const parsed = querySchema.safeParse(searchParams);
  const list = create
    ? null
    : await readBuildings(
        parsed.success ? { page: parsed.data.page, pageSize: parsed.data.pageSize } : null,
      );
  const choices = create ? await readBuildingProjects() : null;
  if (list?.status === "signed-out" || choices?.status === "signed-out") redirect(signInPath);
  if (list?.status === "ok" && list.data.page > Math.max(1, list.data.totalPages))
    redirect(
      buildingListPath({
        page: Math.max(1, list.data.totalPages),
        pageSize: list.data.pageSize,
        created: searchParams.created === "1",
      }),
    );
  const projected =
    choices?.status === "ok" ? buildingProjectChoicePageSchema.safeParse(choices.data) : null;
  const status = create ? choices?.status : list?.status,
    error =
      status === "forbidden"
        ? labels.forbidden
        : status === "invalid-query"
          ? labels.invalid
          : labels.unavailable;
  return (
    <BackOfficeWorkspace active="buildings">
      <section className={create ? "grid w-full max-w-2xl gap-6" : "grid min-w-0 gap-6"}>
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">
              {create ? labels.create : labels.heading}
            </h1>
            <p className="mt-2 text-muted-foreground">
              {create ? labels.createHint : labels.description}
            </p>
          </div>
          {!create && list?.status === "ok" && (
            <Button
              nativeButton={false}
              render={<Link href={createBuildingPath} prefetch={false} />}
            >
              {labels.create}
            </Button>
          )}
        </header>
        {create ? (
          projected?.success ? (
            <BuildingCreateForm projects={toBuildingProjectReferencePage(projected.data)} />
          ) : (
            <div className="grid gap-3 rounded-lg border border-border bg-card p-5">
              <p role="alert">{error}</p>
              <Link href={createBuildingPath} prefetch={false} className="underline">
                {labels.retry}
              </Link>
              <Link href={buildingsPath} prefetch={false} className="underline">
                {labels.back}
              </Link>
            </div>
          )
        ) : list?.status === "ok" ? (
          <>
            {searchParams.created === "1" && <MutationNotice message={labels.success} />}
            {list.data.items.length ? (
              <BuildingTable
                items={list.data.items}
                rowOffset={(list.data.page - 1) * list.data.pageSize}
              />
            ) : (
              <p className="rounded-lg border border-border bg-card p-5">{labels.empty}</p>
            )}
            <BackOfficeTablePagination
              navigationLabel={labels.pagination}
              path={buildingsPath}
              page={list.data.page}
              pageSize={list.data.pageSize}
              totalPages={list.data.totalPages}
            />
          </>
        ) : (
          <div className="grid gap-3 rounded-lg border border-border bg-card p-5">
            <p role="alert">{error}</p>
            <Link href={buildingsPath} prefetch={false} className="underline">
              {labels.retry}
            </Link>
          </div>
        )}
      </section>
    </BackOfficeWorkspace>
  );
}
