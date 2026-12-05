import { Button } from "@46/ui/button";
import Link from "next/link";
import { redirect } from "next/navigation";
import { backOfficeMessages } from "@/i18n/messages/back-office/th";
import { readBackOfficeUsers } from "@/server/api/users";
import { accountListQuerySchema } from "../account-list-query";
import { accountListPath, createAccountPath, signInPath } from "../back-office-routes";
import { AccountColumnFilterPreview } from "./account-column-filter-preview";
import { AccountListControls } from "./account-list-controls";
import { BackOfficeTablePagination } from "./back-office-table-pagination";
import { AccountListTable } from "./account-list-table";
import { AccountActionFeedback } from "./account-action-feedback";
import { BackOfficeWorkspace } from "./back-office-workspace";

export async function AccountListScreen({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const parsed = accountListQuerySchema.safeParse(searchParams);
  const query = parsed.success ? parsed.data : undefined;
  const { accounts, backOffice } = backOfficeMessages;
  const result = await readBackOfficeUsers(query);
  if (result.status === "signed-out") redirect(signInPath);
  const invalidQuery =
    result.status === "invalid-query" || (result.status === "ok" && !parsed.success);

  if (result.status === "ok" && !invalidQuery) {
    const lastPage = Math.max(1, result.data.totalPages);
    if (result.data.page > lastPage) {
      redirect(
        accountListPath({ status: query?.status, page: lastPage, pageSize: result.data.pageSize }),
      );
    }
  }

  return (
    <BackOfficeWorkspace active="users">
      <section className="grid min-w-0 gap-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">{accounts.heading}</h1>
            <p className="mt-2 text-muted-foreground">{accounts.description}</p>
          </div>
          {result.status === "ok" && result.data.creatableRoles.length > 0 && (
            <Button nativeButton={false} render={<Link href={createAccountPath} />}>
              {accounts.create.heading}
            </Button>
          )}
        </header>
        {result.status === "forbidden" && <p role="alert">{accounts.forbidden}</p>}
        {result.status === "unavailable" && <p role="alert">{backOffice.unavailable}</p>}
        {invalidQuery && (
          <div>
            <p role="alert">{accounts.invalidQuery}</p>
            <Link
              className="mt-2 inline-flex min-h-11 items-center underline"
              href={accountListPath()}
            >
              {accounts.clearFilters}
            </Link>
          </div>
        )}
        {result.status === "ok" && !invalidQuery && (
          <AccountActionFeedback
            initialMessage={searchParams.created === "1" ? accounts.create.success : undefined}
          >
            <AccountListControls
              labels={accounts}
              status={query?.status}
              pageSize={result.data.pageSize}
            />
            <AccountColumnFilterPreview labels={accounts} />
            {result.data.items.length ? (
              <AccountListTable
                items={result.data.items}
                labels={accounts}
                rowOffset={(result.data.page - 1) * result.data.pageSize}
              />
            ) : (
              <p className="rounded-lg border border-border bg-card p-5">{accounts.empty}</p>
            )}
            <BackOfficeTablePagination
              navigationLabel={accounts.pagination}
              path={accountListPath({ status: query?.status })}
              page={result.data.page}
              pageSize={result.data.pageSize}
              totalPages={result.data.totalPages}
            />
          </AccountActionFeedback>
        )}
      </section>
    </BackOfficeWorkspace>
  );
}
