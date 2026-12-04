import Link from "next/link";
import type { Locale } from "@/i18n/locales";
import type { MessageCatalog } from "@/i18n/message-catalog";
import type { AccountStatus } from "../account-list-query";
import { accountListPath } from "../back-office-routes";

export function AccountListPagination({
  locale,
  labels,
  status,
  page,
  hasNextPage,
}: {
  locale: Locale;
  labels: MessageCatalog["accounts"];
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
        {labels.page.replace("{page}", new Intl.NumberFormat(locale).format(page))}
      </p>
      <div className="flex flex-wrap gap-4">
        {links.map((link) => (
          <Link
            key={link.page}
            prefetch={false}
            href={accountListPath(locale, status, link.page)}
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            {link.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
