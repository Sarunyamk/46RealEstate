import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { backOfficeMessages } from "@/i18n/messages/back-office/th";
import { readBackOfficeAuditEvents } from "@/server/api/audit-events";
import { auditEventsPath, backOfficeTablePath, signInPath } from "../back-office-routes";
import { backOfficePageQuery } from "../back-office-table-query";
import { AuditEventTable } from "./audit-event-table";
import { BackOfficeTablePagination } from "./back-office-table-pagination";
import { BackOfficeWorkspace } from "./back-office-workspace";

const auditQuery = z.strictObject(backOfficePageQuery);

export async function AuditEventScreen({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const { audit, backOffice } = backOfficeMessages;
  const parsed = auditQuery.safeParse(searchParams);
  const result = await readBackOfficeAuditEvents(parsed.success ? parsed.data : null);
  if (result.status === "signed-out") redirect(signInPath);
  const data = result.status === "ok" ? result.data : undefined;
  if (data && data.page > Math.max(1, data.totalPages)) {
    redirect(
      backOfficeTablePath(auditEventsPath, {
        page: Math.max(1, data.totalPages),
        pageSize: data.pageSize,
      }),
    );
  }

  const error = {
    forbidden: audit.forbidden,
    "invalid-query": audit.invalidQuery,
    unavailable: backOffice.unavailable,
  }[result.status === "ok" ? "unavailable" : result.status];

  return (
    <BackOfficeWorkspace active="audit">
      <section className="grid min-w-0 gap-6">
        <header>
          <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">{audit.heading}</h1>
          <p className="mt-2 text-muted-foreground">{audit.description}</p>
        </header>
        {data ? (
          data.items.length ? (
            <>
              <AuditEventTable items={data.items} rowOffset={(data.page - 1) * data.pageSize} />
              <BackOfficeTablePagination
                navigationLabel={audit.pagination}
                path={auditEventsPath}
                page={data.page}
                pageSize={data.pageSize}
                totalPages={data.totalPages}
              />
            </>
          ) : (
            <p className="rounded-lg border border-border bg-card p-5">{audit.empty}</p>
          )
        ) : (
          <div className="rounded-lg border border-border bg-card p-5">
            <p role="alert">{error}</p>
            {result.status !== "forbidden" && (
              <Link
                href={auditEventsPath}
                prefetch={false}
                className="mt-2 inline-flex min-h-11 items-center text-sm underline"
              >
                {result.status === "invalid-query" ? audit.firstPage : audit.retry}
              </Link>
            )}
          </div>
        )}
      </section>
    </BackOfficeWorkspace>
  );
}
