import Link from "next/link";
import { redirect } from "next/navigation";
import { getMessages } from "@/i18n/get-messages";
import type { Locale } from "@/i18n/locales";
import { readBackOfficeUsers } from "@/server/api/users";
import { accountListQuerySchema } from "../account-list-query";
import { accountListPath, backOfficePath, signInPath } from "../back-office-routes";
import { AccountListControls } from "./account-list-controls";
import { AccountListPagination } from "./account-list-pagination";
import { AccountListTable } from "./account-list-table";

export async function AccountListScreen({
  locale,
  searchParams,
}: {
  locale: Locale;
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const parsed = accountListQuerySchema.safeParse(searchParams);
  const query = parsed.success ? parsed.data : undefined;
  const [result, { accounts, backOffice }] = await Promise.all([
    readBackOfficeUsers(query),
    getMessages(locale),
  ]);
  if (result.status === "signed-out") redirect(signInPath(locale));
  const invalidQuery =
    result.status === "invalid-query" || (result.status === "ok" && !parsed.success);

  return (
    <section className="grid min-w-0 gap-6">
      <header>
        <Link
          className="inline-flex min-h-11 items-center text-sm underline"
          href={backOfficePath(locale)}
        >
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
            href={accountListPath(locale)}
          >
            {accounts.clearFilters}
          </Link>
        </div>
      )}
      {result.status === "ok" && !invalidQuery && (
        <>
          <AccountListControls locale={locale} labels={accounts} status={query?.status} />
          {result.data.items.length ? (
            <AccountListTable items={result.data.items} labels={accounts} locale={locale} />
          ) : (
            <p className="rounded-lg border border-border bg-card p-5">{accounts.empty}</p>
          )}
          <AccountListPagination
            locale={locale}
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
