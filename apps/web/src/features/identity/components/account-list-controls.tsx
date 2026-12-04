import Link from "next/link";
import type { Locale } from "@/i18n/locales";
import type { MessageCatalog } from "@/i18n/message-catalog";
import { accountStatuses, type AccountStatus } from "../account-list-query";
import { accountListPath } from "../back-office-routes";

export function AccountListControls({
  locale,
  labels,
  status,
}: {
  locale: Locale;
  labels: MessageCatalog["accounts"];
  status: AccountStatus | undefined;
}) {
  const filters = [
    { key: undefined, label: labels.all },
    ...accountStatuses.map((key) => ({ key, label: labels.status[key] })),
  ];

  return (
    <nav aria-label={labels.filter} className="flex flex-wrap gap-2">
      {filters.map(({ key, label }) => (
        <Link
          key={key ?? "all"}
          prefetch={false}
          href={accountListPath(locale, key)}
          aria-current={status === key ? "page" : undefined}
          className="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
