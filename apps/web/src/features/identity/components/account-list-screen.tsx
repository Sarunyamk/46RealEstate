import Link from "next/link";
import { redirect } from "next/navigation";
import { backOfficeMessages } from "@/i18n/messages/back-office/th";
import { readBackOfficeUsers } from "@/server/api/users";
import { accountListQuerySchema } from "../account-list-query";
import { accountListPath, backOfficePath, signInPath } from "../back-office-routes";
import { AccountListControls } from "./account-list-controls";
import { AccountListPagination } from "./account-list-pagination";
import { AccountListTable } from "./account-list-table";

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

  return (
    <section className="grid min-w-0 gap-6">
      <header>
        <Link className="inline-flex min-h-11 items-center text-sm underline" href={backOfficePath}>
          {backOffice.name}
        </Link>
        <h1 className="text-3xl font-semibold">{accounts.heading}</h1>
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
        <>
          <AccountListControls labels={accounts} status={query?.status} />
          {result.data.items.length ? (
            <AccountListTable items={result.data.items} labels={accounts} />
          ) : (
            <p className="rounded-lg border border-border bg-card p-5">{accounts.empty}</p>
          )}
          <AccountListPagination
            labels={accounts}
            status={query?.status}
            page={result.data.page}
            hasNextPage={result.data.hasNextPage}
          />
        </>
      )}
    </section>
  );
}
