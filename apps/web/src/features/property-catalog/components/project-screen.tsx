import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Button } from "@46/ui/button";
import { MutationNotice } from "@46/ui/mutation-notice";
import { BackOfficeWorkspace } from "@/features/identity/components/back-office-workspace";
import { BackOfficeTablePagination } from "@/features/identity/components/back-office-table-pagination";
import { backOfficePageQuery } from "@/features/identity/back-office-table-query";
import { signInPath } from "@/features/identity/back-office-routes";
import { projectMessages as labels } from "@/i18n/messages/back-office/project.th";
import { readProjects } from "@/server/api/projects";
import { projectsPath, createProjectPath, projectListPath } from "../project-routes";
import { ProjectCreateForm } from "../forms/project-create-form";
import { ProjectTable } from "./project-table";
const querySchema = z.strictObject({ ...backOfficePageQuery, created: z.literal("1").optional() });
export async function ProjectScreen({
  create = false,
  searchParams = {},
}: {
  create?: boolean;
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const parsed = querySchema.safeParse(searchParams);
  // The Nest list operation supplies the authoritative Catalog read boundary for the create screen too.
  const list = await readProjects(
    create
      ? { page: 1, pageSize: 10 }
      : parsed.success
        ? { page: parsed.data.page, pageSize: parsed.data.pageSize }
        : null,
  );
  if (list.status === "signed-out") redirect(signInPath);
  if (!create && list.status === "ok" && list.data.page > Math.max(1, list.data.totalPages))
    redirect(
      projectListPath({
        page: Math.max(1, list.data.totalPages),
        pageSize: list.data.pageSize,
        created: searchParams.created === "1",
      }),
    );
  const error =
    list.status === "forbidden"
      ? labels.forbidden
      : list.status === "invalid-query"
        ? labels.invalid
        : labels.unavailable;
  return (
    <BackOfficeWorkspace active="projects">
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
          {!create && list.status === "ok" && (
            <Button
              nativeButton={false}
              render={<Link href={createProjectPath} prefetch={false} />}
            >
              {labels.create}
            </Button>
          )}
        </header>
        {list.status === "ok" ? (
          create ? (
            <ProjectCreateForm />
          ) : (
            <>
              {searchParams.created === "1" && <MutationNotice message={labels.success} />}
              {list.data.items.length ? (
                <ProjectTable
                  items={list.data.items}
                  rowOffset={(list.data.page - 1) * list.data.pageSize}
                />
              ) : (
                <p className="rounded-lg border border-border bg-card p-5">{labels.empty}</p>
              )}
              <BackOfficeTablePagination
                navigationLabel={labels.pagination}
                path={projectsPath}
                page={list.data.page}
                pageSize={list.data.pageSize}
                totalPages={list.data.totalPages}
              />
            </>
          )
        ) : (
          <div className="grid gap-3 rounded-lg border border-border bg-card p-5">
            <p role="alert">{error}</p>
            <Link
              href={create ? createProjectPath : projectsPath}
              prefetch={false}
              className="underline"
            >
              {labels.retry}
            </Link>
          </div>
        )}
        {create && list.status !== "ok" && (
          <Link
            href={projectsPath}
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
