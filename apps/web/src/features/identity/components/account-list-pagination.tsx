import Link from "next/link";
import { backOfficeLocale } from "@/i18n/locales";
import type { BackOfficeMessages } from "@/i18n/messages/back-office/th";
import type { AccountStatus } from "../account-list-query";
import { accountListPath } from "../back-office-routes";

export function AccountListPagination({
  labels,
  status,
  page,
  hasNextPage,
}: {
  labels: BackOfficeMessages["accounts"];
  status: AccountStatus | undefined;
  page: number;
  hasNextPage: boolean;
}) {
  const links = [
    ...(page > 1 ? [{ label: labels.previous, page: page - 1 }] : []),
    ...(hasNextPage ? [{ label: labels.next, page: page + 1 }] : []),
  ];
  return (
    <nav
      aria-label={labels.pagination}
      className="flex flex-wrap items-center justify-between gap-2"
    >
      <p className="text-sm text-muted-foreground">
        {labels.page.replace("{page}", new Intl.NumberFormat(backOfficeLocale).format(page))}
      </p>
      <div className="flex flex-wrap gap-4">
        {links.map((link) => (
          <Link
            key={link.page}
            prefetch={false}
            href={accountListPath(status, link.page)}
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            {link.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
